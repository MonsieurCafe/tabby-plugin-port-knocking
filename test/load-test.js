/* eslint-disable */
// Minimal smoke test: load the built bundle outside Tabby with stubbed
// tabby-core / tabby-settings modules, and check the Angular module shape.
const path = require('path')
const Module = require('module')

// Tabby is a JIT app: the compiler is loaded at bootstrap.
require('@angular/compiler')

class ConfigProvider { }
class ConfigService { }
class ProfilesService { }
class NotificationsService { }
class SettingsTabProvider { }

const stubs = {
    'tabby-core': { ConfigProvider, ConfigService, ProfilesService, NotificationsService },
    'tabby-settings': { SettingsTabProvider },
}

const originalLoad = Module._load
Module._load = function (request, parent, isMain) {
    if (stubs[request]) {
        return stubs[request]
    }
    return originalLoad.apply(this, arguments)
}

try {
    const mod = require(path.resolve(__dirname, '..', 'dist', 'index.js'))
    const ngModule = mod.default ?? mod
    if (typeof ngModule !== 'function') {
        throw new Error('default export is not an NgModule class')
    }
    const def = ngModule.ɵmod
    if (!def) {
        throw new Error('NgModule metadata (ɵmod) missing')
    }
    const inj = ngModule.ɵinj
    if (!inj) {
        throw new Error('NgModule injector metadata (ɵinj) missing')
    }
    const providers = (inj.providers ?? []).length
    const declarations = (def.declarations ?? []).length
    console.log('bundle loaded OK')
    console.log('module:', ngModule.name || '(anonymous)')
    console.log('providers:', providers, 'declarations:', declarations)
    if (providers < 2 || declarations < 1) {
        process.exitCode = 1
    }
} catch (e) {
    console.error('smoke test failed:', e)
    process.exitCode = 1
} finally {
    Module._load = originalLoad
}
