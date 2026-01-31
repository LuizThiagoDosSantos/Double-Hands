require("dotenv").config()

const express = require("express")
const bodyParser = require("body-parser")

const fs = require("fs")
const path = require("path")

const app = express()
app.use(express.urlencoded({ extended: true }))
app.use(express.json())
app.use(express.static("public"))

const ADMIN_USER = process.env.ADMIN_USERNAME
const ADMIN_PASS = process.env.ADMIN_PASSWORD

const UNIVERSEIDS = path.join(__dirname, "universeids.json")

// Helper: read numbers
function getIds() {
    if (!fs.existsSync(UNIVERSEIDS)) return []
    return JSON.parse(fs.readFileSync(UNIVERSEIDS, "utf8"))
}

//Helper: save numbers
function saveIds(ids) {
    fs.writeFileSync(UNIVERSEIDS, JSON.stringify(ids, null, 2), "utf8")
}

console.log("ENV:", ADMIN_USER, ADMIN_PASS)

// Login page
app.get("/admin", (req, res) => {
    res.send(`
    <form method="POST">
        <input name="username" placeholder="Username" required/>
        <input name="password" placeholder="Password" required/>
        <button type="submit">Login</button>
    </form>
    `)
})

// Login handler
app.post("/admin", (req, res) => {
    const { username, password } = req.body
    if (username != ADMIN_USER || password !== ADMIN_PASS) {
        return res.status(403).send("Forbidden")
    }

    const ids = getIds()

    res.send(`
    <h2>Welcome Admin</h2>

    <form id="addForm">
        <label>Add Id</label>
        <input name="number" type="number" placeholder="Enter UniverseId" required/>
        <button type="submit">Add</button>
    </form>

    <form id="removeForm">
        <label>Remove Id</label>
        <input name="number" type="number" placeholder="Enter UniverseId" required/>
        <button type="submit">Remove</button>
    </form>

    <h3>Current Universe Ids</h3>
    <ul id="idsList">
        ${ids.map(n => `<li>${n}</li>`).join("")}
    </ul>

    <script>
        const idsList = document.getElementById("idsList")

        function updateList(newIds) {
            idsList.innerHTML = newIds.map(n => '<li>' + n + '</li>').join('')
        }

        // Add ID
        document.getElementById("addForm").addEventListener("submit", async (e) => {
            e.preventDefault()
            const number = e.target.number.value
            const res = await fetch("/admin/add-id", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ number })
            })
            const data = await res.json()
            if (data.success) updateList(data.ids)
            e.target.number.value = ""
        })

        // Remove ID
        document.getElementById("removeForm").addEventListener("submit", async (e) => {
            e.preventDefault()
            const number = e.target.number.value
            const res = await fetch("/admin/remove-id", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ number })
            })
            const data = await res.json()
            if (data.success) updateList(data.ids)
            e.target.number.value = ""
        })
    </script>
    `)
})


// Add ID
app.post("/admin/add-id", (req, res) => {
    const { number } = req.body
    const num = Number(number)
    if (isNaN(num)) return res.status(400).json({ success: false, error: "Invalid number" })

    const ids = getIds()
    if (!ids.includes(num)) ids.push(num)
    saveIds(ids)

    res.json({ success: true, ids })
})

// Remove ID
app.post("/admin/remove-id", (req, res) => {
    const { number } = req.body
    const num = Number(number)
    if (isNaN(num)) return res.status(400).json({ success: false, error: "Invalid number" })

    let ids = getIds()
    ids = ids.filter(id => id !== num)
    saveIds(ids)

    res.json({ success: true, ids })
})


// client end point for reading ids
app.get("/ids", (req, res) => {
    res.json(getIds())
})

app.listen(3000, () => {
    console.log("Server running")
})