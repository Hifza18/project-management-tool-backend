const express = require("express");
const pool = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();


// =====================================================
// CREATE PROJECT
// =====================================================

router.post("/", authMiddleware, async (req, res) => {

    try {

        const {
            name,
            description
        } = req.body;

        // Get owner directly from verified JWT
        const owner_id = req.user.id;

        if (!name) {

            return res.status(400).json({
                message: "Project name is required"
            });
        }

        const result = await pool.query(
            `INSERT INTO projects
            (name, description, owner_id)
            VALUES ($1, $2, $3)
            RETURNING *`,
            [
                name,
                description || null,
                owner_id
            ]
        );

        res.status(201).json({

            message:
                "Project created successfully",

            project:
                result.rows[0]
        });

    } catch (error) {

        console.error(
            "Project creation error:",
            error
        );

        res.status(500).json({
            message: "Server error"
        });
    }
});


// =====================================================
// GET ALL PROJECTS
// =====================================================

router.get("/", authMiddleware, async (req, res) => {

    try {

        const result = await pool.query(
            `SELECT 
                projects.id,
                projects.name,
                projects.description,
                projects.owner_id,
                users.name AS owner_name,
                projects.created_at
             FROM projects
             JOIN users
             ON projects.owner_id = users.id
             ORDER BY projects.created_at DESC`
        );

        res.json({
            projects: result.rows
        });

    } catch (error) {

        console.error(
            "Fetch projects error:",
            error
        );

        res.status(500).json({
            message: "Server error"
        });
    }
});


module.exports = router;