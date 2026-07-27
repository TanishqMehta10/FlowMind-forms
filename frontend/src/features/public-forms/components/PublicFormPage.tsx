import React, { useEffect, useState, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { publicFormsService } from '../../../services/public-forms.service';
import type { PublicFormField } from '../../../services/public-forms.service';
import { SectionRenderer } from './SectionRenderer';
import { FormProgress } from './FormProgress';
import { SubmitButton } from './SubmitButton';
import { SuccessScreen } from './SuccessScreen';
import { Card, CardContent } from '../../../components/ui/card';
import { AlertCircle, ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '../../../components/ui/button';

import { useToastStore } from '../../../store/useToastStore';

export const PublicFormPage: React.FC = () => {
  const { slug } = useParams();
  const { addToast } = useToastStore();
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Fetch public form schema
  const { data: form, isLoading, isError } = useQuery({
    queryKey: ['public-form', slug],
    queryFn: () => publicFormsService.getPublicForm(slug!),
    enabled: !!slug,
  });

  const fields = useMemo(() => form?.published_version?.fields || [], [form]);
  const rules = useMemo(() => form?.published_version?.rules || [], [form]);

  // Group fields into steps split by dividers
  const stepSections = useMemo(() => {
    if (fields.length === 0) return [];
    const sections: PublicFormField[][] = [];
    let currentSec: PublicFormField[] = [];

    fields.forEach((f) => {
      if (f.field_type === 'divider') {
        if (currentSec.length > 0) {
          sections.push(currentSec);
          currentSec = [];
        }
      } else {
        currentSec.push(f);
      }
    });

    if (currentSec.length > 0) {
      sections.push(currentSec);
    }
    return sections;
  }, [fields]);

  const { register, handleSubmit, watch, trigger, reset, setValue, formState: { errors } } = useForm({
    mode: 'onTouched',
  });

  // Watch values for real-time rule evaluation
  const watchedValues = watch();

  // Evaluate dynamic field visibilities and flags
  const { hiddenFields, disabledFields, requiredFields } = useMemo(() => {
    const hidden = new Set<string>();
    const disabled = new Set<string>();
    const required = new Set<string>();

    // Sort rules by execution_order
    const activeRules = [...rules]
      .filter((r) => r.is_active)
      .sort((a, b) => a.execution_order - b.execution_order);

    activeRules.forEach((rule) => {
      const val = watchedValues[rule.source_field_key];
      let match = false;

      const valStr = val !== undefined && val !== null ? String(val).trim() : '';
      const compStr = rule.comparison_value !== null ? String(rule.comparison_value).trim() : '';

      switch (rule.operator) {
        case 'equals':
          match = valStr === compStr;
          break;
        case 'not_equals':
          match = valStr !== compStr;
          break;
        case 'greater_than':
          match = !isNaN(Number(valStr)) && !isNaN(Number(compStr)) && Number(valStr) > Number(compStr);
          break;
        case 'less_than':
          match = !isNaN(Number(valStr)) && !isNaN(Number(compStr)) && Number(valStr) < Number(compStr);
          break;
        case 'contains':
          match = valStr.toLowerCase().includes(compStr.toLowerCase());
          break;
        case 'starts_with':
          match = valStr.toLowerCase().startsWith(compStr.toLowerCase());
          break;
        case 'ends_with':
          match = valStr.toLowerCase().endsWith(compStr.toLowerCase());
          break;
        case 'is_empty':
          match = valStr === '';
          break;
        case 'is_not_empty':
          match = valStr !== '';
          break;
        default:
          break;
      }

      if (match) {
        switch (rule.action_type) {
          case 'show':
            hidden.delete(rule.target_field_key);
            break;
          case 'hide':
            hidden.add(rule.target_field_key);
            break;
          case 'enable':
            disabled.delete(rule.target_field_key);
            break;
          case 'disable':
            disabled.add(rule.target_field_key);
            break;
          case 'require':
            required.add(rule.target_field_key);
            break;
          case 'optional':
            required.delete(rule.target_field_key);
            break;
          default:
            break;
        }
      }
    });

    return { hiddenFields: hidden, disabledFields: disabled, requiredFields: required };
  }, [rules, watchedValues]);

  // Load localStorage draft auto-saves
  useEffect(() => {
    if (slug) {
      const saved = localStorage.getItem(`form-draft-${slug}`);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          Object.keys(parsed).forEach((k) => {
            setValue(k, parsed[k]);
          });
        } catch (e) {
          console.error('Failed to parse form draft', e);
        }
      }
    }
  }, [slug, setValue]);

  // Auto-save local draft on values change
  useEffect(() => {
    if (slug && Object.keys(watchedValues).length > 0) {
      localStorage.setItem(`form-draft-${slug}`, JSON.stringify(watchedValues));
    }
  }, [slug, watchedValues]);

  const mutation = useMutation({
    mutationFn: (answers: Record<string, any>) =>
      publicFormsService.submitPublicForm(slug!, answers),
    onSuccess: () => {
      addToast({ type: 'success', title: 'Response submitted successfully!' });
      setIsSubmitted(true);
      if (slug) {
        localStorage.removeItem(`form-draft-${slug}`);
      }
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || err.response?.data?.detail || 'Failed to submit response.';
      setSubmitError(typeof msg === 'string' ? msg : JSON.stringify(msg));
      addToast({ type: 'error', title: 'Failed to submit response', description: typeof msg === 'string' ? msg : 'Error occurred' });
    },
  });

  const onSubmit = (data: any) => {
    setSubmitError(null);
    // Remove answers for hidden or disabled fields
    const filteredAnswers: Record<string, any> = {};
    Object.keys(data).forEach((key) => {
      if (!hiddenFields.has(key) && !disabledFields.has(key)) {
        filteredAnswers[key] = data[key];
      }
    });

    mutation.mutate(filteredAnswers);
  };

  const handleNext = async () => {
    const currentSectionFields = stepSections[currentStep] || [];
    const fieldKeys = currentSectionFields
      .filter((f) => !hiddenFields.has(f.field_key))
      .map((f) => f.field_key);

    // Validate only fields on the current step before advancing
    const isValid = await trigger(fieldKeys);
    if (isValid) {
      setCurrentStep((prev) => Math.min(prev + 1, stepSections.length - 1));
    }
  };

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  };

  const handleReset = () => {
    reset();
    setCurrentStep(0);
    setIsSubmitted(false);
    setSubmitError(null);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-slate-500">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900 mb-4" />
        <span>Loading Form Layout...</span>
      </div>
    );
  }

  if (isError || !form) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <Card className="max-w-md w-full border-rose-200 bg-rose-50/50 text-left">
          <CardContent className="p-6 space-y-4 text-center">
            <div className="h-12 w-12 bg-rose-100 rounded-full flex items-center justify-center text-rose-600 mx-auto">
              <AlertCircle className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-rose-900">Form Not Available</h3>
              <p className="text-xs text-rose-700">
                This link is invalid or the form template has been unpublished.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <SuccessScreen formTitle={form.title} onReset={handleReset} />
      </div>
    );
  }

  const currentSection = stepSections[currentStep] || [];
  // Filter visible fields for section
  const visibleFields = currentSection.filter((f) => !hiddenFields.has(f.field_key));

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 sm:p-6 text-slate-900">
      <div className="max-w-2xl w-full space-y-6">
        {/* Header Title Card */}
        <Card className="border-slate-200 shadow-sm text-left rounded-3xl overflow-hidden bg-white">
          <CardContent className="p-6 sm:p-8 space-y-3">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950">
              {form.title}
            </h1>
            {form.description && (
              <p className="text-sm text-slate-500 leading-relaxed font-medium">
                {form.description}
              </p>
            )}
            <FormProgress currentStep={currentStep + 1} totalSteps={stepSections.length} />
          </CardContent>
        </Card>

        {submitError && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-sm font-semibold text-rose-700 text-left flex items-start space-x-2 animate-shake">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        {/* Inputs Content Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <Card className="border-slate-200 shadow-sm rounded-3xl bg-white overflow-hidden">
            <CardContent className="p-6 sm:p-8">
              <SectionRenderer
                fields={visibleFields}
                register={register}
                errors={errors}
                disabledFields={disabledFields}
                requiredFields={requiredFields}
                setValue={setValue}
              />
            </CardContent>
          </Card>

          {/* Controls Footer buttons */}
          <div className="flex items-center space-x-3 pt-2">
            {currentStep > 0 && (
              <Button
                type="button"
                variant="outline"
                className="flex-1 py-6 rounded-xl font-bold"
                onClick={handleBack}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Previous Step
              </Button>
            )}

            {currentStep < stepSections.length - 1 ? (
              <Button
                type="button"
                className="flex-1 py-6 rounded-xl font-bold bg-slate-900 text-white"
                onClick={handleNext}
              >
                Next Step
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            ) : (
              <div className="flex-1">
                <SubmitButton
                  isLoading={mutation.isPending}
                  disabled={mutation.isPending}
                />
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
export default PublicFormPage;
