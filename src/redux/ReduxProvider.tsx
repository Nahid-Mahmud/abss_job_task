import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { Provider } from 'react-redux'
import { startAuthListener } from './features/auth/auth.listener'
import store from './store'

const ReduxProvider = ({ children }: { children: ReactNode }) => {
  useEffect(() => {
    const unsubscribe = startAuthListener(store.dispatch, store.getState)
    return () => {
      unsubscribe()
    }
  }, [])

  return <Provider store={store}>{children}</Provider>
}

export default ReduxProvider
