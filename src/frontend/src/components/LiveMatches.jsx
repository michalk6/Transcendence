import { useEffect, useState } from 'react'
import ListGroup from 'react-bootstrap/ListGroup'
import Button from 'react-bootstrap/Button'
import Alert from 'react-bootstrap/Alert'
import { apiFetch, ensureFreshAccessToken } from '../api'
import ListPagination from './ListPagination'
import UserProfile from './UserProfile'

const MATCHES_PAGE_SIZE = 10

export default function LiveMatches({ userId, onWatch, onResume }) {
  const [matches, setMatches] = useState(null)
  const [matchesPage, setMatchesPage] = useState(1)
  const [matchesCount, setMatchesCount] = useState(0)
  const [error, setError] = useState('')
  const [profileUsername, setProfileUsername] = useState(null)
  const [reconnectKey, setReconnectKey] = useState(0)

  const totalMatchesPages = Math.ceil(matchesCount / MATCHES_PAGE_SIZE)

  async function fetchMatches(pageNumber) {
    const params = new URLSearchParams({
      status: 'in_progress',
      page_size: MATCHES_PAGE_SIZE,
      page: pageNumber,
    })
    const response = await apiFetch('/api/games/tic_tac_toe_ultimate/matches/?' + params)
    if (!response.ok) {
      setError('Could not load live matches.')
      return
    }
    const data = await response.json()
    setError('')
    setMatches(data.results)
    setMatchesCount(data.count)
    setMatchesPage(pageNumber)
  }

  useEffect(() => {
    fetchMatches(1)

    let socket = null
    let closedByUs = false
    let retryTimer = null

    ensureFreshAccessToken().then((sessionAlive) => {
      if (!sessionAlive || closedByUs) {
        return
      }
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      socket = new WebSocket(protocol + '//' + window.location.host + '/ws/games/tictactoe/lobby/')

      socket.onmessage = (event) => {
        const data = JSON.parse(event.data)
        if (data.type === 'matches_updated') {
          fetchMatches(1)
        }
      }

      socket.onclose = (event) => {
        if (closedByUs || event.code === 1000 || event.code >= 4000) {
          return
        }
        retryTimer = setTimeout(() => setReconnectKey((key) => key + 1), 2000)
      }
    })

    return () => {
      closedByUs = true
      clearTimeout(retryTimer)
      if (socket) {
        socket.close()
      }
    }
  }, [reconnectKey])

  function renderPlayer(username) {
    return (
      <Button
        variant="link"
        className="p-0 border-0 text-decoration-none username-truncate"
        onClick={() => setProfileUsername(username)}
      >
        {username}
      </Button>
    )
  }

  let errorAlert = null
  if (error) {
    errorAlert = <Alert variant="danger" className="py-2">{error}</Alert>
  }

  let matchesContent = null
  if (matches && matches.length === 0) {
    matchesContent = <p className="text-body-secondary">No matches in progress right now.</p>
  } else if (matches) {
    matchesContent = (
      <ListGroup className="mb-3">
        {matches.map((match) => {
          let mySymbol = null
          if (match.player_x === userId) {
            mySymbol = 'X'
          } else if (match.player_o === userId) {
            mySymbol = 'O'
          }

          let actionButton = (
            <Button size="sm" variant="outline-info" onClick={() => onWatch(match.id)}>
              Watch
            </Button>
          )
          if (mySymbol) {
            actionButton = (
              <Button size="sm" className="btn-register" onClick={() => onResume(match.id, mySymbol)}>
                Resume
              </Button>
            )
          }

          return (
            <ListGroup.Item
              key={match.id}
              className="d-flex justify-content-between align-items-center gap-3"
            >
              <span>
                Match #{match.id}: {renderPlayer(match.player_x_username)} vs {renderPlayer(match.player_o_username)}
              </span>
              {actionButton}
            </ListGroup.Item>
          )
        })}
      </ListGroup>
    )
  }

  return (
    <div>
      {errorAlert}
      {matchesContent}
      <ListPagination page={matchesPage} totalPages={totalMatchesPages} onChange={fetchMatches} />

      <UserProfile
        username={profileUsername}
        onClose={() => setProfileUsername(null)}
      />
    </div>
  )
}
