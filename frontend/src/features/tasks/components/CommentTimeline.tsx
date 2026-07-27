import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { tasksService } from '../../../services/tasks.service';
import { Button } from '../../../components/ui/button';
import { MessageSquare, Calendar, Send } from 'lucide-react';

interface CommentTimelineProps {
  taskId: number;
  comments: string | null;
}

export const CommentTimeline: React.FC<CommentTimelineProps> = ({ taskId, comments }) => {
  const queryClient = useQueryClient();
  const [newComment, setNewComment] = useState('');

  const mutation = useMutation({
    mutationFn: (commentText: string) => tasksService.addComment(taskId, commentText),
    onSuccess: () => {
      setNewComment('');
      queryClient.invalidateQueries({ queryKey: ['tasks', 'detail', taskId] });
    },
  });

  const handleSend = () => {
    if (newComment.trim()) {
      mutation.mutate(newComment.trim());
    }
  };

  const parsedComments = comments
    ? comments.split('\n').filter((c) => c.trim() !== '')
    : [];

  return (
    <div className="space-y-4 text-left">
      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center">
        <MessageSquare className="h-4 w-4 mr-1.5 text-slate-400" />
        Activity & Comments
      </h4>

      {/* List Comments */}
      {parsedComments.length === 0 ? (
        <p className="text-xs text-slate-400 italic py-2">No comments posted yet.</p>
      ) : (
        <div className="relative border-l border-slate-200 pl-4 space-y-4">
          {parsedComments.map((comment, index) => (
            <div key={index} className="relative text-xs">
              {/* Dot indicator */}
              <div className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-slate-450" />
              <div className="bg-slate-50 border border-slate-150 rounded-xl p-3 space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                  <span>Auditor / Manager</span>
                  <span className="flex items-center">
                    <Calendar className="h-3 w-3 mr-1" />
                    Comment Log
                  </span>
                </div>
                <p className="text-slate-800 leading-relaxed font-medium break-words">
                  {comment}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Comment Input */}
      <div className="space-y-2 pt-2 border-t border-slate-150">
        <textarea
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Add a comment to this task..."
          rows={3}
          className="block w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 text-xs placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900"
        />
        <div className="flex justify-end">
          <Button
            size="sm"
            onClick={handleSend}
            disabled={!newComment.trim() || mutation.isPending}
            isLoading={mutation.isPending}
          >
            <Send className="h-3.5 w-3.5 mr-1.5" />
            Add Note
          </Button>
        </div>
      </div>
    </div>
  );
};
export default CommentTimeline;
