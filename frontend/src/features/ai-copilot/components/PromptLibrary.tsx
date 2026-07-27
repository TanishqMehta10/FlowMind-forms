import React from 'react';
import { Sparkles, Calendar, CreditCard, ShieldAlert, Users, School, HeartPulse, ShieldCheck, ShoppingCart } from 'lucide-react';

export interface PromptTemplate {
  title: string;
  prompt: string;
  icon: React.ComponentType<any>;
}

const STARTER_PROMPTS: PromptTemplate[] = [
  {
    title: 'Employee Leave Approval',
    prompt: 'I need an employee leave approval process. Employees should enter: Employee Name, Leave Dates, Reason. If leave is more than 5 days, Manager approval and HR approval are required. Otherwise only Manager approval.',
    icon: Calendar,
  },
  {
    title: 'Vendor Registration',
    prompt: 'Create a supplier vendor registration form collecting legal company name, Category (Software, Office, Consulting), Tax ID number, and W-9 document attachment. Approval goes to Procurement lead first and Compliance officer next.',
    icon: ShieldCheck,
  },
  {
    title: 'Expense Reimbursement',
    prompt: 'Create an expense reimbursement form. Collect claimant name, category, total amount, and receipt file upload. Manager approval required, followed by Finance compliance audit checking receipts.',
    icon: CreditCard,
  },
  {
    title: 'Purchase Request',
    prompt: 'Create a procurement purchase request workflow. Capture item details, unit price, quantity, and manager budget authorization limits.',
    icon: ShoppingCart,
  },
  {
    title: 'Employee Onboarding',
    prompt: 'Create an employee onboarding onboarding checklist. Ask for new hire name, department, start date, and signed employment agreement upload.',
    icon: Users,
  },
  {
    title: 'Scholarship Application',
    prompt: 'Create a scholarship program application. Capture applicant details, school major, transcript upload, and statement of purpose. Workflow requires Academic Dean approval.',
    icon: School,
  },
  {
    title: 'Hospital Admission',
    prompt: 'Create a hospital intake patient admission. Store name, emergency contact, current symptoms, and primary care insurance card scan.',
    icon: HeartPulse,
  },
  {
    title: 'Equipment Inspection',
    prompt: 'Create a machinery equipment safety inspection sheet. Record machine ID, inspector name, status (Pass/Fail), and defect image uploads.',
    icon: ShieldAlert,
  },
];

interface PromptLibraryProps {
  onSelect: (prompt: string) => void;
}

export const PromptLibrary: React.FC<PromptLibraryProps> = ({ onSelect }) => {
  return (
    <div className="space-y-3 text-left">
      <div className="flex items-center space-x-1.5 text-slate-400 font-bold text-xs uppercase tracking-wider">
        <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
        <span>FlowMind AI Prompt Library</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {STARTER_PROMPTS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.title}
              type="button"
              onClick={() => onSelect(item.prompt)}
              className="p-3 bg-white/40 border border-slate-200/60 rounded-xl text-left hover:bg-slate-100 hover:border-slate-300 transition-all duration-200 flex items-start space-x-3 group"
            >
              <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600 group-hover:bg-indigo-100/80 transition-colors shrink-0">
                <Icon className="h-4 w-4" />
              </div>
              <div className="space-y-0.5 min-w-0">
                <p className="text-xs font-bold text-slate-800 leading-none group-hover:text-slate-950">
                  {item.title}
                </p>
                <p className="text-[10px] text-slate-400 font-medium truncate mt-1">
                  {item.prompt}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
