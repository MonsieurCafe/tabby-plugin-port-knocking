import { ConfigProvider } from 'tabby-core'

/**
 * Defaults are merged into config.store by the ConfigService.
 * Everything here ends up encrypted at rest when Tabby's vault is enabled.
 */
export class PortKnockingConfigProvider extends ConfigProvider {
    defaults = {
        portKnocking: {
            /** Comma/space separated list, e.g. "12345,23456,34567" */
            sequence: '',
            /** Delay between two SYN, in milliseconds */
            delayMs: 300,
            /** Delay after the last SYN before opening the SSH tab */
            waitMs: 800,
        },
    }
}
