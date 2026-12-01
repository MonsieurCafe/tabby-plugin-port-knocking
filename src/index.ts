import { NgModule } from '@angular/core'
import { CommonModule } from '@angular/common'
import { FormsModule } from '@angular/forms'
import { ConfigProvider } from 'tabby-core'
import { SettingsTabProvider } from 'tabby-settings'

import { PortKnockingConfigProvider } from './config'
import { PortKnockingTabProvider } from './settings'
import { KnockService } from './services/knock.service'
import { PortKnockingSettingsComponent } from './components/portKnockingSettings.component'

@NgModule({
    imports: [
        CommonModule,
        FormsModule,
    ],
    declarations: [
        PortKnockingSettingsComponent,
    ],
    providers: [
        KnockService,
        { provide: ConfigProvider, useClass: PortKnockingConfigProvider, multi: true },
        { provide: SettingsTabProvider, useClass: PortKnockingTabProvider, multi: true },
    ],
})
// eslint-disable-next-line @typescript-eslint/no-extraneous-class
export default class PortKnockingModule { }
