import React, { useState, useEffect } from 'react';
import { Send, MessageSquare, Trash2, ShieldAlert } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { dbService } from '../dbService';
import { Comment, UserRole } from '../types';

interface CommentsSectionProps {
  animeId: string;
}

export const CommentsSection: React.FC<CommentsSectionProps> = ({ animeId }) => {
  const { user } = useAuth() as any;
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadComments();
  }, [animeId]);

  const loadComments = async () => {
    try {
      const list = await dbService.getComments(animeId);
      setComments(list);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!newComment.trim()) return;

    setSubmitting(true);
    try {
      const commentObj: Comment = {
        commentId: 'cmt-' + Math.random().toString(36).substr(2, 9),
        userId: user.uid,
        userName: user.name,
        userAvatar: user.avatar,
        animeId: animeId,
        message: newComment.trim(),
        createdAt: new Date().toISOString()
      };
      
      await dbService.addComment(commentObj);
      setNewComment('');
      // Optimistic state update
      setComments(prev => [commentObj, ...prev]);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (confirm("Are you sure you want to delete this comment?")) {
      try {
        await dbService.deleteComment(commentId);
        setComments(prev => prev.filter(c => c.commentId !== commentId));
      } catch (e) {
        console.error(e);
      }
    }
  };

  const formatTime = (isoString: string) => {
    const date = new Date(isoString);
    const diffMs = Date.now() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="glass-panel border border-white/5 rounded-2xl p-6 md:p-8 text-white font-sans max-w-4xl">
      <div className="flex items-center gap-2 mb-6 border-b border-white/5 pb-4">
        <MessageSquare className="w-5 h-5 text-anime-accent" />
        <h3 className="text-lg font-bold font-display tracking-tight flex items-center gap-2">
          Discussion Board
          <span className="text-xs bg-white/10 text-white/60 px-2 py-0.5 rounded-full font-sans font-normal">
            {comments.length} Comments
          </span>
        </h3>
      </div>

      {/* Write Comment Form */}
      {user ? (
        <form onSubmit={handleSubmit} className="flex gap-4 mb-8">
          <img 
            src={user.avatar} 
            alt={user.name} 
            className="w-10 h-10 rounded-full border border-anime-accent/30 object-cover" 
          />
          <div className="flex-1 relative">
            <input
              type="text"
              placeholder="Join the discussion... write what you liked about this episode!"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              disabled={submitting}
              className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-4 pr-12 text-xs text-white placeholder-white/20 focus:outline-none focus:border-anime-accent focus:ring-1 focus:ring-anime-neutral focus:bg-white/10 transition-all"
            />
            <button
              type="submit"
              disabled={submitting || !newComment.trim()}
              className="absolute right-2 top-2 w-8 h-8 rounded-lg bg-anime-accent hover:bg-anime-accent/95 disabled:bg-white/10 disabled:text-white/30 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-white/5 rounded-xl p-4 text-center border border-white/5 mb-8 text-xs text-white/50 leading-relaxed max-w-lg mx-auto">
          Please access your user profile or log in to join the discussion board and leave a comments.
        </div>
      )}

      {/* Comments List */}
      <div className="space-y-6">
        {comments.length === 0 ? (
          <div className="py-8 text-center text-xs text-white/30 font-sans">
            No comments yet. Be the first to start the discussion!
          </div>
        ) : (
          comments.map(cmt => {
            const canDelete = user && (user.uid === cmt.userId || user.role === UserRole.ADMIN || user.role === UserRole.MODERATOR);
            const isManagerComment = cmt.userId === 'demo-admin-uid' || cmt.userId === 'demo-admin-uid-google';

            return (
              <div key={cmt.commentId} className="flex gap-4 group/comment border-b border-white/5 pb-5 last:border-0 last:pb-0 animate-fade-in text-xs font-sans">
                <img 
                  src={cmt.userAvatar} 
                  alt={cmt.userName} 
                  className="w-9 h-9 rounded-full object-cover border border-white/10" 
                />
                
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white hover:text-anime-accent cursor-pointer">
                        {cmt.userName}
                      </span>
                      {isManagerComment && (
                        <span className="text-[8px] bg-anime-accent/20 border border-anime-accent/30 text-anime-accent px-1 rounded font-display font-semibold uppercase">
                          STUDIO MOD
                        </span>
                      )}
                      <span className="text-[10px] text-white/40 font-mono">
                        {formatTime(cmt.createdAt)}
                      </span>
                    </div>

                    {canDelete && (
                      <button 
                        onClick={() => handleDelete(cmt.commentId)}
                        className="p-1.5 text-white/20 hover:text-red-400 rounded hover:bg-white/5 opacity-0 group-hover/comment:opacity-100 transition-all cursor-pointer"
                        title="Delete comment"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  
                  <p className="text-white/80 text-xs mt-1.5 leading-relaxed font-sans pr-4">
                    {cmt.message}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
export default CommentsSection;
