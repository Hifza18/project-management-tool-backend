const express = require("express");
const pool = require("../config/db");
const authenticateToken = require("../middleware/authMiddleware");

const router = express.Router();


// =====================================================
// CREATE TASK
// =====================================================

router.post("/", authenticateToken, async (req, res) => {

    try {

        const {
            project_id,
            title,
            description,
            assigned_to,
            status,
            priority,
            due_date
        } = req.body;


        if (!project_id || !title) {

            return res.status(400).json({
                message:
                    "Project ID and task title are required"
            });
        }


        // Check that the logged-in user owns the project

        const projectCheck =
            await pool.query(
                `SELECT id
                 FROM projects
                 WHERE id = $1
                 AND owner_id = $2`,
                [
                    project_id,
                    req.user.id
                ]
            );


        if (projectCheck.rows.length === 0) {

            return res.status(403).json({
                message:
                    "You are not authorized to add tasks to this project"
            });
        }


        const result =
            await pool.query(
                `INSERT INTO tasks
                (
                    project_id,
                    title,
                    description,
                    assigned_to,
                    status,
                    priority,
                    due_date
                )
                VALUES
                ($1, $2, $3, $4, $5, $6, $7)
                RETURNING *`,
                [
                    project_id,
                    title,
                    description || null,
                    assigned_to || null,
                    status || "To Do",
                    priority || "Medium",
                    due_date || null
                ]
            );


        res.status(201).json({

            message:
                "Task created successfully",

            task:
                result.rows[0]
        });


    } catch (error) {

        console.error(
            "Task creation error:",
            error
        );

        res.status(500).json({
            message: "Server error"
        });
    }
});


// =====================================================
// GET TASKS FOR PROJECT
// =====================================================

router.get(
    "/project/:project_id",
    authenticateToken,
    async (req, res) => {

        try {

            const {
                project_id
            } = req.params;


            // Check project ownership

            const projectCheck =
                await pool.query(
                    `SELECT id
                     FROM projects
                     WHERE id = $1
                     AND owner_id = $2`,
                    [
                        project_id,
                        req.user.id
                    ]
                );


            if (projectCheck.rows.length === 0) {

                return res.status(403).json({
                    message:
                        "You are not authorized to view these tasks"
                });
            }


            const result =
                await pool.query(
                    `SELECT
                        tasks.id,
                        tasks.project_id,
                        tasks.title,
                        tasks.description,
                        tasks.assigned_to,
                        users.name AS assigned_user,
                        tasks.status,
                        tasks.priority,
                        tasks.due_date,
                        tasks.created_at
                     FROM tasks
                     LEFT JOIN users
                     ON tasks.assigned_to = users.id
                     WHERE tasks.project_id = $1
                     ORDER BY tasks.created_at DESC`,
                    [
                        project_id
                    ]
                );


            res.json({

                tasks:
                    result.rows
            });


        } catch (error) {

            console.error(
                "Fetch tasks error:",
                error
            );

            res.status(500).json({
                message: "Server error"
            });
        }
    }
);


// =====================================================
// UPDATE TASK
// =====================================================

router.put(
    "/:id",
    authenticateToken,
    async (req, res) => {

        try {

            const {
                id
            } = req.params;

            const {
                title,
                description,
                assigned_to,
                status,
                priority,
                due_date
            } = req.body;


            // Check whether task belongs
            // to a project owned by logged-in user

            const taskCheck =
                await pool.query(
                    `SELECT tasks.id
                     FROM tasks
                     JOIN projects
                     ON tasks.project_id = projects.id
                     WHERE tasks.id = $1
                     AND projects.owner_id = $2`,
                    [
                        id,
                        req.user.id
                    ]
                );


            if (taskCheck.rows.length === 0) {

                return res.status(403).json({
                    message:
                        "You are not authorized to update this task"
                });
            }


            const result =
                await pool.query(
                    `UPDATE tasks
                     SET
                        title =
                            COALESCE($1, title),

                        description =
                            COALESCE($2, description),

                        assigned_to =
                            COALESCE($3, assigned_to),

                        status =
                            COALESCE($4, status),

                        priority =
                            COALESCE($5, priority),

                        due_date =
                            COALESCE($6, due_date)

                     WHERE id = $7

                     RETURNING *`,
                    [
                        title,
                        description,
                        assigned_to,
                        status,
                        priority,
                        due_date,
                        id
                    ]
                );


            res.json({

                message:
                    "Task updated successfully",

                task:
                    result.rows[0]
            });


        } catch (error) {

            console.error(
                "Task update error:",
                error
            );

            res.status(500).json({
                message: "Server error"
            });
        }
    }
);


// =====================================================
// DELETE TASK
// =====================================================

router.delete(
    "/:id",
    authenticateToken,
    async (req, res) => {

        try {

            const {
                id
            } = req.params;


            // Check whether task belongs
            // to a project owned by logged-in user

            const taskCheck =
                await pool.query(
                    `SELECT tasks.id
                     FROM tasks
                     JOIN projects
                     ON tasks.project_id = projects.id
                     WHERE tasks.id = $1
                     AND projects.owner_id = $2`,
                    [
                        id,
                        req.user.id
                    ]
                );


            if (taskCheck.rows.length === 0) {

                return res.status(403).json({
                    message:
                        "You are not authorized to delete this task"
                });
            }


            const result =
                await pool.query(
                    `DELETE FROM tasks
                     WHERE id = $1
                     RETURNING *`,
                    [
                        id
                    ]
                );


            if (result.rows.length === 0) {

                return res.status(404).json({
                    message:
                        "Task not found"
                });
            }


            res.json({

                message:
                    "Task deleted successfully",

                task:
                    result.rows[0]
            });


        } catch (error) {

            console.error(
                "Task deletion error:",
                error
            );

            res.status(500).json({
                message: "Server error"
            });
        }
    }
);


module.exports = router;