import * as todoRepository from '../repositories/todoRepository.js';


// Get All Tasks
export const getTodos = async (req, res) => {
    try {
        const { workspaceId } = req.query;
        const userId = req.user.id;

        let todos;
        if (workspaceId) {
            todos = await todoRepository.getWorkspaceTodos(workspaceId);
        } else {
            todos = await todoRepository.getPersonalTodos(userId);
        }

        res.status(200).json(todos);
    } catch (error) {
        console.error('Error fetching todos:', error);
        res.status(500).json({ error: 'Failed to fetch tasks' });
    }
};


// Create a New Task
export const createTodo = async (req, res) => {
    try {
        const { title, description, priority, due_date, workspaceId, assignedTo, assignAll } = req.body;
        const ownerId = req.user.id;

        if (!title) {
            return res.status(400).json({ error: 'Title is required' });
        }

        let isApproved = true;

        if (workspaceId) {
            const role = await todoRepository.getUserWorkspaceRole(workspaceId, ownerId);
            if (role === 'MEMBER') {
                isApproved = false;
            }
        }

        const finalAssignedTo = assignAll ? null : assignedTo;

        const newTodo = await todoRepository.create( title,description,priority,due_date,ownerId,
            workspaceId,finalAssignedTo,assignAll,isApproved
        );

        res.status(201).json(newTodo);
    } catch (error) {
        console.error('Error creating todo:', error);
        res.status(500).json({ error: 'Failed to create task' });
    }
};


// Update Task Details
export const updateTodo = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, description, status, priority, due_date } = req.body;

        const updatedTodo = await todoRepository.update(id,title,description,status,priority,due_date);

        if (!updatedTodo) {
            return res.status(404).json({ error: 'Task not found' });
        }

        res.status(200).json(updatedTodo);
    } catch (error) {
        console.error('Error updating todo:', error);
        res.status(500).json({ error: 'Failed to update task' });
    }
};


// Delete a Task
export const deleteTodo = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        const task = await todoRepository.findById(id);

        if (!task) {
            return res.status(404).json({ error: 'Task not found' });
        }

        if (task.workspace_id) {
            if (task.owner_id !== userId) {
                const role = await todoRepository.getUserWorkspaceRole(task.workspace_id, userId);

                if (role !== 'ADMIN') {
                    return res.status(403).json({
                        error: 'Only the task owner or a Workspace Admin can delete this task.'
                    });
                }
            }
        } else if (task.owner_id !== userId) {
            return res.status(403).json({
                error: 'Unauthorized to delete this task.'
            });
        }

        await todoRepository.remove(id);
        res.status(200).json({ message: 'Task deleted successfully' });
    } catch (error) {
        console.error('Error deleting todo:', error);
        res.status(500).json({ error: 'Failed to delete task' });
    }
};


// Get Task by ID
export const getTodoById = async (req, res) => {
    try {
        const { id } = req.params;

        const todo = await todoRepository.findById(id);

        if (!todo) {
            return res.status(404).json({ error: 'Task not found' });
        }

        res.status(200).json(todo);
    } catch (error) {
        console.error('Error fetching todo by ID:', error);
        res.status(500).json({ error: 'Failed to fetch task' });
    }
};


// Approve a Task
export const approveTask = async (req, res) => {
    try {
        const { id } = req.params;

        const task = await todoRepository.findById(id);

        if (!task) {
            return res.status(404).json({ error: 'Task not found' });
        }

        const role = await todoRepository.getUserWorkspaceRole(task.workspace_id, req.user.id);

        if (role !== 'ADMIN') {
            return res.status(403).json({ error: 'Only Admins can approve tasks.' });
        }

        const updated = await todoRepository.approveTask(id);
        res.status(200).json(updated);
    } catch (error) {
        console.error('Error approving task:', error);
        res.status(500).json({ error: 'Failed to approve task' });
    }
};