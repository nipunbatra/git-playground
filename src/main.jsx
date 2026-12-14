import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'
import School from './School'

function Game() {
  const [route, navigate] = useState(location.hash.slice(1))
  useEffect(() => {
    function change() {
      // Old workspace bookmarks lead to the very same saved exercise.
      const id = location.hash.slice(1).replace(/^lab-(?=\d+$)/, '')
      if (location.hash.startsWith('#lab-'))
        history.replaceState(null, '', '#' + id)
      navigate(id)
      window.scrollTo(0, 0)
    }
    change()
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  return <School route={route.replace(/^lab-/, '')} />
}
createRoot(document.getElementById('root')).render(<Game />)
