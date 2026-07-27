import { Link } from 'react-router-dom';
import type { FormData } from '../../../services/forms.service';
import { Button } from '../../../components/ui/button';
import { Globe, GlobeLock, Edit3, Trash2, Archive, RotateCcw } from 'lucide-react';

interface FormsTableProps {
  forms: FormData[];
  onDelete: (form: FormData) => void;
  onPublishToggle: (form: FormData) => void;
  onArchive: (form: FormData) => void;
  onRestore: (form: FormData) => void;
}

export const FormsTable: React.FC<FormsTableProps> = ({
  forms,
  onDelete,
  onPublishToggle,
  onArchive,
  onRestore,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm hidden md:block">
      <table className="min-w-full divide-y divide-slate-200 text-left">
        <thead className="bg-slate-50">
          <tr>
            <th className="px-6 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Title & Description
            </th>
            <th className="px-6 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Status
            </th>
            <th className="px-6 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Public Link Slug
            </th>
            <th className="px-6 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-slate-100">
          {forms.map((form) => (
            <tr key={form.id} className="hover:bg-slate-50/50 transition-colors">
              <td className="px-6 py-4">
                <p className="text-sm font-semibold text-slate-900">{form.title}</p>
                {form.description && (
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{form.description}</p>
                )}
              </td>
              <td className="px-6 py-4">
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
              </td>
              <td className="px-6 py-4">
                {form.is_published && form.slug && !form.is_archived ? (
                  <a
                    href={`/public-form/${form.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-medium text-slate-600 hover:text-slate-900 underline"
                  >
                    {form.slug}
                  </a>
                ) : (
                  <span className="text-xs text-slate-400">—</span>
                )}
              </td>
              <td className="px-6 py-4 text-right space-x-1.5 flex items-center justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  title={form.is_published ? 'Unpublish' : 'Publish'}
                  onClick={() => onPublishToggle(form)}
                  disabled={form.is_archived}
                >
                  {form.is_published ? <GlobeLock className="h-4 w-4 text-slate-600" /> : <Globe className="h-4 w-4 text-slate-600" />}
                </Button>
                {form.is_archived ? (
                  <Button
                    variant="outline"
                    size="sm"
                    title="Edit details (Disabled on Archived)"
                    disabled
                  >
                    <Edit3 className="h-4 w-4 text-slate-300" />
                  </Button>
                ) : (
                  <Link to={`/forms/${form.id}/builder`}>
                    <Button
                      variant="outline"
                      size="sm"
                      title="Edit Form"
                    >
                      <Edit3 className="h-4 w-4 text-slate-600" />
                    </Button>
                  </Link>
                )}
                {form.is_archived ? (
                  <Button
                    variant="outline"
                    size="sm"
                    title="Restore form"
                    onClick={() => onRestore(form)}
                  >
                    <RotateCcw className="h-4 w-4 text-emerald-600" />
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    title="Archive form"
                    onClick={() => onArchive(form)}
                  >
                    <Archive className="h-4 w-4 text-amber-600" />
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  title="Delete form"
                  onClick={() => onDelete(form)}
                >
                  <Trash2 className="h-4 w-4 text-rose-600" />
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
export default FormsTable;
