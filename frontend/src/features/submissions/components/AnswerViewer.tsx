import React from 'react';
import type { SubmissionAnswer } from '../../../services/submissions.service';

interface AnswerViewerProps {
  answers: SubmissionAnswer[];
}

export const AnswerViewer: React.FC<AnswerViewerProps> = ({ answers }) => {
  if (answers.length === 0) {
    return (
      <div className="py-6 text-center text-slate-400 text-xs">
        No answers recorded for this submission.
      </div>
    );
  }

  const renderAnswerValue = (ans: SubmissionAnswer) => {
    // If the answer value has multiple entries (e.g. checkbox array stored in answer_json)
    if (ans.field_type === 'checkbox' && ans.answer_json && Array.isArray(ans.answer_json)) {
      return (
        <div className="flex flex-wrap gap-1.5 mt-1.5">
          {ans.answer_json.map((v: string) => (
            <span
              key={v}
              className="inline-flex items-center px-2 py-0.5 rounded-lg text-xs bg-slate-100 border border-slate-200 text-slate-700 font-semibold"
            >
              {v}
            </span>
          ))}
        </div>
      );
    }

    const val = ans.answer_value;
    if (val === null || val === undefined || val === '') {
      return <span className="text-slate-400 italic">No answer provided</span>;
    }

    return (
      <p className="text-xs font-semibold text-slate-900 bg-slate-50 p-2 border border-slate-150 rounded-lg mt-1 break-words">
        {val}
      </p>
    );
  };

  return (
    <div className="space-y-4">
      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Submitted Answers</h4>
      <div className="grid grid-cols-1 gap-4">
        {answers.map((ans) => (
          <div key={ans.field_key} className="text-left space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700">{ans.field_label}</label>
              <span className="text-[10px] text-slate-400 font-mono">
                {ans.field_key} ({ans.field_type})
              </span>
            </div>
            {renderAnswerValue(ans)}
          </div>
        ))}
      </div>
    </div>
  );
};
export default AnswerViewer;
