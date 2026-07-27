import React from 'react';
import { Link } from 'react-router-dom';
import type { FormData } from '../../../services/forms.service';
import { Card, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Globe, GlobeLock, Edit3, Trash2, Archive, RotateCcw } from 'lucide-react';

interface FormCardProps {
  form: FormData;
  onDelete: (form: FormData) => void;
  onPublishToggle: (form: FormData) => void;
  onArchive: (form: FormData) => void;
  onRestore: (form: FormData) => void;
}

export const FormCard: React.FC<FormCardProps> = ({
  form,
  onDelete,
  onPublishToggle,
  onArchive,
  onRestore,
}) => {
  return (
    <Card className="md:hidden text-left shadow-sm">
      <CardContent className="p-4 space-y-3">
        <div>
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-slate-900">{form.title}</h4>
            {form.is_archived ? (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">
                ARCHIVED
              </span>
            ) : (
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                form.is_published
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-slate-100 text-slate-800'
              }`}>
                {form.is_published ? 'PUBLISHED' : 'DRAFT'}
              </span>
            )}
          </div>
          {form.description && (
            <p className="text-xs text-slate-500 mt-1 line-clamp-2">{form.description}</p>
          )}
        </div>

        {form.is_published && form.slug && !form.is_archived && (
          <div className="text-xs">
            <span className="font-medium text-slate-500">Public Link: </span>
            <a
              href={`/public-form/${form.slug}`}
              target="_blank"
              rel="noreferrer"
              className="text-slate-700 underline font-semibold"
            >
              {form.slug}
            </a>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
          <Button
            variant="outline"
            size="sm"
            className="flex-1 justify-center"
            onClick={() => onPublishToggle(form)}
            disabled={form.is_archived}
          >
            {form.is_published ? <GlobeLock className="h-4 w-4 mr-1.5" /> : <Globe className="h-4 w-4 mr-1.5" />}
            {form.is_published ? 'Unpublish' : 'Publish'}
          </Button>
          
          {form.is_archived ? (
            <Button
              variant="outline"
              size="sm"
              className="flex-1 justify-center"
              disabled
            >
              <Edit3 className="h-4 w-4 mr-1.5 text-slate-300" />
              Edit
            </Button>
          ) : (
            <Link to={`/forms/${form.id}/builder`} className="flex-1 sm:w-auto">
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-center"
              >
                <Edit3 className="h-4 w-4 mr-1.5" />
                Edit
              </Button>
            </Link>
          )}
          {form.is_archived ? (
            <Button
              variant="outline"
              size="sm"
              className="flex-1 justify-center"
              onClick={() => onRestore(form)}
            >
              <RotateCcw className="h-4 w-4 mr-1.5 text-emerald-600" />
              Restore
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="flex-1 justify-center"
              onClick={() => onArchive(form)}
            >
              <Archive className="h-4 w-4 mr-1.5 text-amber-600" />
              Archive
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            className="flex-1 justify-center"
            onClick={() => onDelete(form)}
          >
            <Trash2 className="h-4 w-4 mr-1.5 text-rose-600" />
            <span className="text-rose-600">Delete</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
export default FormCard;
