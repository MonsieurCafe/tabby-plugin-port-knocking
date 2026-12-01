import { ChangeDetectorRef, Component, HostBinding } from '@angular/core'
import { ConfigService, NotificationsService, ProfilesService } from 'tabby-core'
import { KnockService } from '../services/knock.service'

interface KnockRow {
    id: string
    name: string
    host: string
    profile: any
    state: 'idle'|'knocking'|'ok'|'error'
    message: string
    lastKnock: number|null
}

// localStorage is not encrypted and never touches the vault, so remembering
// when a knock was sent does not require unlocking anything.
const LAST_KNOCK_PREFIX = 'tabby-port-knocking:last-knock:'

function readLastKnock (id: string): number|null {
    try {
        const raw = localStorage.getItem(LAST_KNOCK_PREFIX + id)
        const value = raw ? parseInt(raw, 10) : NaN
        return Number.isFinite(value) ? value : null
    } catch {
        return null
    }
}

function writeLastKnock (id: string, when: number): void {
    try {
        localStorage.setItem(LAST_KNOCK_PREFIX + id, String(when))
    } catch { /* storage full or unavailable */ }
}

function formatFrenchDateTime (when: number): string {
    return new Date(when).toLocaleString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
    })
}


@Component({
    selector: 'port-knocking-settings',
    template: `
        <h3 class="mb-2">Port knocking</h3>
        <p class="text-muted mb-3">
            Envoie une séquence de ports TCP (SYN) vers l'hôte d'un profil, puis ouvre la connexion SSH si demandé.
        </p>

        <div class="row align-items-end mb-2">
            <div class="col-md-5 mb-2">
                <label class="form-label">Séquence de ports</label>
                <input class="form-control" [(ngModel)]="sequence" placeholder="12345,23456,34567">
                <small class="text-muted">
                    La séquence doit correspondre au serveur ciblé (voir la configuration du serveur).
                </small>
            </div>
            <div class="col-md-2 mb-2">
                <label class="form-label">Délai entre SYN (ms)</label>
                <input type="number" class="form-control" [(ngModel)]="delayMs" min="0">
            </div>
            <div class="col-md-2 mb-2">
                <label class="form-label">Attente après knock (ms)</label>
                <input type="number" class="form-control" [(ngModel)]="waitMs" min="0">
            </div>
            <div class="col-md-3 mb-2">
                <button class="btn btn-primary me-2" (click)="save()" [disabled]="saving">Enregistrer</button>
                <button class="btn btn-outline-secondary" (click)="loadProfiles()" [disabled]="loadingProfiles">Actualiser</button>
            </div>
        </div>

        <table class="table table-sm table-hover align-middle mt-3" *ngIf="rows.length; else noProfiles">
            <thead>
                <tr>
                    <th>Profil</th>
                    <th>Hôte</th>
                    <th class="text-end">Actions</th>
                </tr>
            </thead>
            <tbody>
                <tr *ngFor="let row of rows">
                    <td>
                        <div>{{ row.name }}</div>
                        <small class="text-muted d-block" *ngIf="row.message">{{ row.message }}</small>
                        <small class="text-muted d-block" *ngIf="!row.message && row.lastKnock">
                            Dernier knock : {{ formatLastKnock(row.lastKnock) }}
                        </small>
                    </td>
                    <td><code>{{ row.host || '—' }}</code></td>
                    <td class="text-end text-nowrap">
                        <button class="btn btn-sm btn-outline-secondary me-2"
                                (click)="knock(row, false)"
                                [disabled]="row.state === 'knocking' || !row.host">
                            {{ row.state === 'knocking' ? 'Envoi…' : 'Knock' }}
                        </button>
                        <button class="btn btn-sm btn-primary"
                                (click)="knock(row, true)"
                                [disabled]="row.state === 'knocking' || !row.host">
                            Knock + SSH
                        </button>
                    </td>
                </tr>
            </tbody>
        </table>
        <ng-template #noProfiles>
            <p class="text-muted mt-3">
                Aucun profil SSH trouvé. Créez d'abord une connexion SSH dans « Profils et connexions ».
            </p>
        </ng-template>
    `,
})
export class PortKnockingSettingsComponent {
    @HostBinding('class.content-box') true

    rows: KnockRow[] = []
    sequence = ''
    delayMs = 300
    waitMs = 800
    saving = false
    loadingProfiles = false

    constructor (
        private config: ConfigService,
        private profiles: ProfilesService,
        private knockService: KnockService,
        private notifications: NotificationsService,
        private cdr: ChangeDetectorRef,
    ) { }

    async ngOnInit (): Promise<void> {
        const settings = this.config.store.portKnocking
        this.sequence = settings?.sequence ?? ''
        this.delayMs = settings?.delayMs ?? 300
        this.waitMs = settings?.waitMs ?? 800
        await this.loadProfiles()
    }

    async loadProfiles (): Promise<void> {
        this.loadingProfiles = true
        try {
            const profiles = await this.profiles.getProfiles()
            const seen = new Set<string>()
            this.rows = profiles
                .filter(profile => profile.type === 'ssh' && !profile.isTemplate)
                .filter(profile => {
                    if (seen.has(profile.id)) {
                        return false
                    }
                    seen.add(profile.id)
                    return true
                })
                .map(profile => ({
                    id: profile.id,
                    name: profile.name || '(sans nom)',
                    host: profile.options?.host ?? '',
                    profile,
                    state: 'idle' as const,
                    message: '',
                    lastKnock: readLastKnock(profile.id),
                }))
        } catch (error) {
            this.notifications.error('Impossible de charger les profils', String(error))
        } finally {
            this.loadingProfiles = false
            this.cdr.detectChanges()
        }
    }

    formatLastKnock (when: number|null): string {
        return when ? formatFrenchDateTime(when) : ''
    }

    async save (): Promise<void> {
        this.saving = true
        this.cdr.detectChanges()
        try {
            const settings = this.config.store.portKnocking
            if (!settings) {
                this.notifications.error('Configuration du plugin indisponible')
                return
            }
            settings.sequence = (this.sequence ?? '').trim()
            settings.delayMs = Number(this.delayMs) || 0
            settings.waitMs = Number(this.waitMs) || 0
            await this.config.save()
            this.notifications.notice('Séquence de knock enregistrée')
        } catch (error) {
            this.notifications.error("Échec de l'enregistrement", String(error))
        } finally {
            this.saving = false
            this.cdr.detectChanges()
        }
    }

    async knock (row: KnockRow, connect: boolean): Promise<void> {
        if (row.state === 'knocking') {
            return
        }

        const ports = this.knockService.parsePorts(this.sequence)
        if (!ports.length) {
            this.notifications.error('Séquence vide ou invalide')
            return
        }
        if (!row.host) {
            this.notifications.error("Ce profil n'a pas d'hôte")
            return
        }

        // Nothing is written to the config here: config.save() goes through the
        // vault and would ask for the passphrase again. A simple knock must not
        // touch the vault, so only the "Enregistrer" button persists settings.
        row.state = 'knocking'
        row.message = `Envoi de ${ports.length} SYN vers ${row.host}…`
        this.cdr.detectChanges()

        try {
            await this.knockService.knock(row.host, ports, Number(this.delayMs) || 0)
            const when = Date.now()
            row.state = 'ok'
            row.lastKnock = when
            row.message = ''
            writeLastKnock(row.id, when)
            this.notifications.notice(`Knock envoyé à ${row.host} à ${formatFrenchDateTime(when)}`)
            this.cdr.detectChanges()

            if (connect) {
                const wait = Number(this.waitMs) || 0
                if (wait > 0) {
                    await new Promise(resolve => setTimeout(resolve, wait))
                }
                await this.profiles.launchProfile(row.profile)
            }
        } catch (error) {
            row.state = 'error'
            row.message = `Erreur : ${String((error as any)?.message ?? error)}`
            this.notifications.error('Knock en erreur', String((error as any)?.message ?? error))
        } finally {
            this.cdr.detectChanges()
        }
    }
}
