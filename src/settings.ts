import { Injectable } from '@angular/core'
import { SettingsTabProvider } from 'tabby-settings'
import { PortKnockingSettingsComponent } from './components/portKnockingSettings.component'

@Injectable()
export class PortKnockingTabProvider extends SettingsTabProvider {
    id = 'port-knocking'
    icon = 'bolt'
    title = 'Port knocking'

    getComponentType (): any {
        return PortKnockingSettingsComponent
    }
}
