import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { useI18n } from '../i18n/LocaleContext'

const initialState = { data: null, loading: true, error: null }

function reducer(state, action) {
  if (action.type === 'loading') return { ...state, loading: true, error: null }
  if (action.type === 'success') return { data: action.data, loading: false, error: null }
  if (action.type === 'error') return { data: null, loading: false, error: action.error }
  return state
}

export default function useAdminResource(fetcher, params) {
  const [state, dispatch] = useReducer(reducer, initialState)
  const [nonce, setNonce] = useState(0)
  const { locale } = useI18n()
  const fetcherRef = useRef(fetcher)
  const paramsKey = JSON.stringify(params || {})

  useEffect(() => {
    fetcherRef.current = fetcher
  })

  useEffect(() => {
    let active = true

    dispatch({ type: 'loading' })

    fetcherRef
      .current(JSON.parse(paramsKey))
      .then((data) => {
        if (active) dispatch({ type: 'success', data })
      })
      .catch((error) => {
        if (active) dispatch({ type: 'error', error })
      })

    return () => {
      active = false
    }
  }, [paramsKey, nonce, locale])

  const reload = useCallback(() => setNonce((value) => value + 1), [])

  return { ...state, reload }
}
