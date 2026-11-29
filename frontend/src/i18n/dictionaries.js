import enAdminPages from './en/admin-pages.json'
import enAdminShell from './en/admin-shell.json'
import enApi from './en/api.json'
import enAuth from './en/auth.json'
import enBrowse from './en/browse.json'
import enListings from './en/listings.json'
import enMock from './en/mock.json'
import enShell from './en/shell.json'
import enWallet from './en/wallet.json'
import frAdminPages from './fr/admin-pages.json'
import frAdminShell from './fr/admin-shell.json'
import frApi from './fr/api.json'
import frAuth from './fr/auth.json'
import frBrowse from './fr/browse.json'
import frListings from './fr/listings.json'
import frMock from './fr/mock.json'
import frShell from './fr/shell.json'
import frWallet from './fr/wallet.json'

export const dictionaries = {
  en: {
    ...enShell,
    ...enBrowse,
    ...enAuth,
    ...enListings,
    ...enWallet,
    ...enApi,
    ...enMock,
    ...enAdminShell,
    ...enAdminPages,
  },
  fr: {
    ...frShell,
    ...frBrowse,
    ...frAuth,
    ...frListings,
    ...frWallet,
    ...frApi,
    ...frMock,
    ...frAdminShell,
    ...frAdminPages,
  },
}
