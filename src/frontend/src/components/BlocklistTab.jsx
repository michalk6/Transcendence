import { useEffect, useState } from 'react'
import Button from 'react-bootstrap/Button'
import ListGroup from 'react-bootstrap/ListGroup'
import Alert from 'react-bootstrap/Alert'
import { getCsrfToken } from '../csrf'
import { apiFetch } from '../api'
import SearchBox from './SearchBox'
import ListPagination from './ListPagination'

const BLOCKED_PAGE_SIZE = 10

export default function BlocklistTab({ reloadKey, onOpenProfile }) {
  const [blocked, setBlocked] = useState([])
  const [blockedTerm, setBlockedTerm] = useState('')
  const [blockedPage, setBlockedPage] = useState(1)
  const [blockedCount, setBlockedCount] = useState(0)
  const [error, setError] = useState('')

  const totalBlockedPages = Math.ceil(blockedCount / BLOCKED_PAGE_SIZE)

  async function fetchBlockedPage(pageNumber) {
    const params = new URLSearchParams({
      search: blockedTerm,
      page_size: BLOCKED_PAGE_SIZE,
      page: pageNumber,
    })
    const response = await apiFetch('/api/users/me/blocklist/?' + params)
    if (!response.ok) {
      setError('Could not load blocklist.')
      return
    }

    const data = await response.json()
    setBlocked(data.results)
    setBlockedCount(data.count)
    setBlockedPage(pageNumber)
  }

  useEffect(() => {
    fetchBlockedPage(1)
  }, [reloadKey])

  async function handleBlockedSearch(event) {
    event.preventDefault()
    await fetchBlockedPage(1)
  }

  async function handleUnblock(userId) {
    setError('')

    const response = await apiFetch('/api/relations/blocklist/' + userId + '/remove/', {
      method: 'POST',
      headers: { 'X-CSRFToken': getCsrfToken() },
    })

    if (!response.ok) {
      setError('Could not unblock user.')
      return
    }

    await fetchBlockedPage(blockedPage)
  }

  let errorAlert = null
  if (error) {
    errorAlert = <Alert variant="danger" className="py-2">{error}</Alert>
  }

  return (
    <>
      {errorAlert}

      <div className="text-body-secondary mb-1">Blocked ({blockedCount})</div>

      <SearchBox
        value={blockedTerm}
        onChange={setBlockedTerm}
        onSubmit={handleBlockedSearch}
        placeholder="Search blocked users…"
      />

      <ListPagination page={blockedPage} totalPages={totalBlockedPages} onChange={fetchBlockedPage} />

      <ListGroup>
        {blocked.length === 0 && (
          <ListGroup.Item className="text-body-secondary">
            You haven't blocked anyone.
          </ListGroup.Item>
        )}
        {blocked.map((user) => (
          <ListGroup.Item
            key={user.id}
            className="d-flex justify-content-between align-items-center"
          >
            <Button
              variant="link"
              className="p-0 text-decoration-none username-truncate"
              onClick={() => onOpenProfile(user.username)}
            >
              {user.username}
            </Button>
            <Button
              size="sm"
              variant="outline-secondary"
              onClick={() => handleUnblock(user.id)}
            >
              Unblock
            </Button>
          </ListGroup.Item>
        ))}
      </ListGroup>
    </>
  )
}
