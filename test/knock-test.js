/* eslint-disable */
// Same algorithm as src/services/knock.service.ts, used to validate the
// sequence end-to-end from this machine before installing the plugin.
const { Socket } = require('net')

const host = process.argv[2]
const ports = (process.argv[3] ?? '').split(',').map(x => parseInt(x, 10)).filter(Boolean)
const delay = parseInt(process.argv[4] ?? '300', 10)

function sendSyn (port) {
    return new Promise(resolve => {
        const socket = new Socket()
        let settled = false
        const finish = () => {
            if (settled) return
            settled = true
            socket.destroy()
            resolve()
        }
        socket.setTimeout(400)
        socket.once('connect', finish)
        socket.once('timeout', finish)
        socket.once('error', finish)
        try { socket.connect(port, host) } catch { finish() }
    })
}

;(async () => {
    for (let i = 0; i < ports.length; i++) {
        process.stdout.write(`SYN -> ${host}:${ports[i]}\n`)
        await sendSyn(ports[i])
        if (i < ports.length - 1) await new Promise(r => setTimeout(r, delay))
    }
    console.log('sequence sent')
})()
