async function getStats(ids) {
    const url = `https://games.roproxy.com/v1/games?universeIds=${ids.join(",")}`
    const res = await fetch(url)
    const json = await res.json()
    return json.data
}
async function getThumbnails(ids) {
    const url = `https://thumbnails.roproxy.com/v1/games/icons?universeIds=${ids.join(",")}&size=512x512&format=Png&isCircular=false`
    const res = await fetch(url)
    const json = await res.json()
    return json.data
}


function formatNumber(n) {
    if (n < 1_000) return n.toLocaleString()
    if (n < 1_000_000) return (n / 1_000).toFixed(1).replace(/\.0$/, "") + "K"
    if (n < 1_000_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M"
    return (n / 1_000_000_000).toFixed(1).replace(/\.0$/, "") + "B"
}

function animateNumber(el, from, to, duration = 700) {
    if (from === to) {
        el.textContent = formatNumber(to)
        return
    }

    const start = performance.now()

    function frame(now) {
        const progress = Math.min((now - start) / duration, 1)
        const value = Math.round(from + (to - from) * progress)
        el.textContent = formatNumber(value)

        if (progress < 1) {
            requestAnimationFrame(frame)
        }
    }

    requestAnimationFrame(frame)
}

const projectsDiv = document.getElementById("projects-grid")
const gameElements = new Map()

async function RenderProjects() {
    const res = await fetch("/ids")
    const ids = await res.json()

    const [stats, thumbs] = await Promise.all([
        getStats(ids),
        getThumbnails(ids)
    ])
    // Sort from most ccu to least
    stats.sort((a, b) => b.playing - a.playing)

    const thumbMap = new Map(
        thumbs.map(t => [t.targetId, t.imageUrl])
    )

    stats.forEach(game => {
        const div = document.createElement("div")
        div.className = "grid-item"

        const img = document.createElement('img')
        img.className = "Thumbnail"
        img.src = thumbMap.get(game.id) || ""

        const title = document.createElement("h3")
        title.textContent = game.name

        const ccu = document.createElement("p")
        ccu.innerHTML = `Playing: <span class="num">0</span>`

        const visits = document.createElement("p")
        visits.innerHTML = `Visits: <span class="num">0</span>`

        const ccuNum = ccu.querySelector(".num")
        const visitsNum = visits.querySelector(".num")

        if (ccuNum) {
            animateNumber(ccuNum, 0, game.playing)
        }
        if (visitsNum) {
            animateNumber(visitsNum, 0, game.visits)
        }

        div.append(img, title, ccu, visits)
        projectsDiv.appendChild(div)


        div.style.cursor = "pointer"
        div.addEventListener("click", () => {
            // Use the rootPlaceId
            window.open(`https://www.roblox.com/games/${game.rootPlaceId}`, "_blank")
        })


        gameElements.set(game.id, {
            ccuEl: ccuNum,
            visitsEl: visitsNum,
            playing: game.playing,
            visits: game.visits
        })
    })

}

const totalVisitsEl = document.getElementById("total-visits")
const totalCcuEl = document.getElementById("total-ccu")

let updating = false

async function UpdateStats() {
    if (updating) return
    updating = true

    try {
        const ids = [...gameElements.keys()]
        const stats = await getStats(ids)

        let totalVisits = 0
        let totalCcu = 0

        stats.forEach(game => {
            const entry = gameElements.get(game.id)
            if (!entry) return

            animateNumber(entry.ccuEl, entry.playing, game.playing)
            animateNumber(entry.visitsEl, entry.visits, game.visits)

            entry.playing = game.playing
            entry.visits = game.visits

            totalVisits += game.visits
            totalCcu += game.playing
        })

        // Animate totals
        animateNumber(totalVisitsEl, parseInt(totalVisitsEl.dataset.current || 0), totalVisits)
        animateNumber(totalCcuEl, parseInt(totalCcuEl.dataset.current || 0), totalCcu)

        // Store current totals
        totalVisitsEl.dataset.current = totalVisits
        totalCcuEl.dataset.current = totalCcu

    } finally {
        updating = false
    }
}

; (async () => {
    await RenderProjects()
    setInterval(UpdateStats, 5000)
})()