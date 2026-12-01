import { Injectable } from '@angular/core'
import { lookup } from 'dns'
import { Socket } from 'net'

const CONNECT_TIMEOUT_MS = 400

/**
 * Sends a knockd-style TCP sequence. knockd only looks at the SYN flag,
 * so a plain TCP connect() followed by an immediate close is enough.
 *
 * The target is resolved to IPv4 explicitly: knockd 0.7.8 only listens on
 * AF_INET, and a hostname with an AAAA record must not send the knock over IPv6.
 */
@Injectable()
export class KnockService {
    parsePorts (value: string): number[] {
        return (value ?? '')
            .split(/[\s,;]+/)
            .map(x => parseInt(x, 10))
            .filter(port => Number.isInteger(port) && port > 0 && port < 65536)
    }

    async knock (host: string, ports: number[], delayMs: number): Promise<void> {
        const address = await this.resolveIPv4(host)
        for (let i = 0; i < ports.length; i++) {
            await this.sendSyn(address, ports[i])
            if (i < ports.length - 1 && delayMs > 0) {
                await this.sleep(delayMs)
            }
        }
    }

    private resolveIPv4 (host: string): Promise<string> {
        return new Promise((resolve, reject) => {
            lookup(host, { family: 4 }, (error, address) => {
                if (error) {
                    reject(error)
                } else {
                    resolve(address)
                }
            })
        })
    }

    private sendSyn (host: string, port: number): Promise<void> {
        return new Promise(resolve => {
            const socket = new Socket()
            let settled = false

            const finish = () => {
                if (settled) {
                    return
                }
                settled = true
                socket.destroy()
                resolve()
            }

            socket.setTimeout(CONNECT_TIMEOUT_MS)
            socket.once('connect', finish)
            socket.once('timeout', finish)
            socket.once('error', finish)

            try {
                socket.connect(port, host)
            } catch {
                finish()
            }
        })
    }

    private sleep (ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms))
    }
}
