import * as commentRepository from '../repositories/commentRepository.js';


// Get Comments for a Todo
export const getComments = async (req, res) => {
    try {
        const { todoId } = req.params;

        const comments = await commentRepository.getByTodoId(todoId);
        res.status(200).json(comments);
    } catch (error) {
        console.error('Error fetching comments:', error);
        res.status(500).json({ error: 'Failed to fetch comments' });
    }
};


// Create a New Comment
export const createComment = async (req, res) => {
    try {
        const { todoId, content } = req.body;
        const userId = req.user.id;

        if (!content || !content.trim()) {
            return res.status(400).json({ error: 'Comment cannot be empty' });
        }

        await commentRepository.addComment(todoId, userId, content);

        const updatedComments = await commentRepository.getByTodoId(todoId);
        res.status(201).json(updatedComments);
    } catch (error) {
        console.error('Error posting comment:', error);
        res.status(500).json({ error: 'Failed to post comment' });
    }
};