const express = require("express");
const pool = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();


// =====================================================
// ADD COMMENT
// =====================================================

router.post("/", authMiddleware, async (req, res) => {

    try {

        const {
            task_id,
            comment
        } = req.body;

        // User ID comes from verified JWT
        const user_id = req.user.id;


        // =================================================
        // VALIDATION
        // =================================================

        if (!task_id || !comment || comment.trim() === "") {

            return res.status(400).json({
                message: "Task ID and comment are required"
            });
        }


        // =================================================
        // CHECK TASK EXISTS
        // =================================================

        const taskCheck =
            await pool.query(
                `SELECT id
                 FROM tasks
                 WHERE id = $1`,
                [task_id]
            );


        if (taskCheck.rows.length === 0) {

            return res.status(404).json({
                message: "Task not found"
            });
        }


        // =================================================
        // INSERT COMMENT
        // =================================================

        const result =
            await pool.query(
                `INSERT INTO comments
                (
                    task_id,
                    user_id,
                    comment
                )
                VALUES
                ($1, $2, $3)
                RETURNING *`,
                [
                    task_id,
                    user_id,
                    comment.trim()
                ]
            );


        res.status(201).json({

            message:
                "Comment added successfully",

            comment:
                result.rows[0]
        });


    } catch (error) {

        console.error(
            "Comment creation error:",
            error
        );

        res.status(500).json({
            message: "Server error"
        });
    }
});


// =====================================================
// GET COMMENTS FOR TASK
// =====================================================

router.get(
    "/task/:task_id",
    authMiddleware,
    async (req, res) => {

        try {

            const {
                task_id
            } = req.params;


            // =================================================
            // CHECK TASK EXISTS
            // =================================================

            const taskCheck =
                await pool.query(
                    `SELECT id
                     FROM tasks
                     WHERE id = $1`,
                    [task_id]
                );


            if (taskCheck.rows.length === 0) {

                return res.status(404).json({
                    message: "Task not found"
                });
            }


            // =================================================
            // GET COMMENTS
            // =================================================

            const result =
                await pool.query(
                    `SELECT
                        comments.id,
                        comments.task_id,
                        comments.user_id,
                        users.name AS user_name,
                        comments.comment,
                        comments.created_at
                     FROM comments
                     JOIN users
                     ON comments.user_id = users.id
                     WHERE comments.task_id = $1
                     ORDER BY comments.created_at ASC`,
                    [task_id]
                );


            res.json({

                comments:
                    result.rows
            });


        } catch (error) {

            console.error(
                "Fetch comments error:",
                error
            );

            res.status(500).json({
                message: "Server error"
            });
        }
    }
);


module.exports = router;