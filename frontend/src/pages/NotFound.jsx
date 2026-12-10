import { Link } from 'react-router-dom'
import StatePanel from '../components/StatePanel'
import { Reveal } from '../components/motion/Reveal'
import { t, useLocaleRefresh } from '../i18n/LocaleContext'

export default function NotFound() {
  useLocaleRefresh()
  return (
    <div className="mx-auto max-w-3xl pt-16 text-center sm:pt-24">
      <p
        aria-hidden="true"
        className="select-none text-[6rem] font-extrabold leading-none text-chalk/15 sm:text-[9rem]"
      >
        404
      </p>
      <Reveal zoom className="-mt-6 sm:-mt-10">
        <StatePanel
          variant="error"
          title={t('browse.notFound.title')}
          message={t('browse.notFound.message')}
        />
        <div className="mt-5">
          <Link to="/" className="btn btn-amber">
            {t('browse.notFound.returnToBoard')}
          </Link>
        </div>
      </Reveal>
    </div>
  )
}
