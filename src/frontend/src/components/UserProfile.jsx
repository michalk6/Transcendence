import { useEffect, useState } from 'react'
import Modal from 'react-bootstrap/Modal'
import Alert from 'react-bootstrap/Alert'
import Form from 'react-bootstrap/Form'
import ListGroup from 'react-bootstrap/ListGroup'
import { apiFetch } from '../api'
import { fetchPlayerStats } from '../ranking'
import PlayerStats from './PlayerStats'
import ListPagination from './ListPagination'
import SearchBox from './SearchBox'
import Button from 'react-bootstrap/Button'
import { getCsrfToken } from '../csrf'

const FRIENDS_PAGE_SIZE = 10

export default function UserProfile({ username, onClose, onlineUserIds }) {
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const [stats, setStats] = useState(null)
  const [avatarVersion, setAvatarVersion] = useState(0)
  const [friends, setFriends] = useState([])
  const [friendsPage, setFriendsPage] = useState(1)
  const [friendsCount, setFriendsCount] = useState(0)
  const [mutuality, setMutuality] = useState('all')
  const [sort, setSort] = useState('')
  const [friendsTerm, setFriendsTerm] = useState('')

  async function fetchFriends(page, nextMutuality = mutuality, nextSort = sort, nextTerm = friendsTerm) {
    const params = new URLSearchParams({
      page: page,
      page_size: FRIENDS_PAGE_SIZE,
    })
    if (nextMutuality !== 'all') {
      params.set('mutuality', nextMutuality)
    }
    if (nextSort) {
      params.set('sort', nextSort)
    }
    if (nextTerm) {
      params.set('search', nextTerm)
    }
    const response = await apiFetch('/api/users/profile/' + username + '/friends/?' + params)
    if (!response.ok) {
      return
    }
    const data = await response.json()
    setFriends(data.results)
    setFriendsCount(data.count)
    setFriendsPage(page)
  }

  function handleFriendsSearch(event) {
    event.preventDefault()
    fetchFriends(1)
  }

  function handleMutualityChange(event) {
    const value = event.target.value
    setMutuality(value)
    fetchFriends(1, value, sort)
  }

  function handleSortChange(event) {
    const value = event.target.value
    setSort(value)
    fetchFriends(1, mutuality, value)
  }

  async function handleSendRequest(friendId) {
    setError('')

    const response = await apiFetch('/api/relations/friend-requests/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRFToken': getCsrfToken(),
      },
      body: JSON.stringify({ receiver: friendId }),
    })

    if (!response.ok) {
      const data = await response.json()
      const firstError = Object.values(data).find((value) => Array.isArray(value))
      setError(data.detail || (firstError && firstError[0]) || 'Could not send friend request.')
      return
    }

    setFriends((prev) =>
      prev.map((friend) =>
        friend.id === friendId ? { ...friend, friendship_status: 'request_sent' } : friend
      )
    )
  }

  function renderFriendAction(friend) {
    if (friend.friendship_status === 'self') {
      return <span className="small accent-neon">You</span>
    }
    if (friend.friendship_status === 'friends') {
      return <span className="small text-success">Friend</span>
    }
    if (friend.friendship_status === 'request_sent') {
      return <span className="small text-body-secondary">Request sent</span>
    }
    if (friend.friendship_status === 'request_received') {
      return <span className="small text-body-secondary">Wants to be friends</span>
    }
    if (friend.friendship_status === 'none') {
      return (
        <Button size="sm" variant="outline-secondary" onClick={() => handleSendRequest(friend.id)}>
          Add friend
        </Button>
      )
    }
    return null
  }


  useEffect(() => {
    if (!username) {
      return
    }

    async function fetchProfile() {
      setError('')
      setProfile(null)
      setStats(null)
      setFriends([])
      setFriendsCount(0)
      setMutuality('all')
      setSort('')
      setFriendsTerm('')
      fetchPlayerStats(username).then(setStats)

      const response = await apiFetch('/api/users/profile/' + username + '/')
      if (!response.ok) {
        setError('Could not load profile.')
        return
      }
      setAvatarVersion(Date.now())
      const data = await response.json()
      setProfile(data)
      fetchFriends(1, 'all', '', '')
    }
    fetchProfile()
  }, [username])

  let errorAlert = null
  if (error) {
    errorAlert = <Alert variant="danger" className="py-2">{error}</Alert>
  }

  let profileContent = null
  if (profile) {
    let fullName = ''
    if (profile.first_name || profile.last_name) {
      fullName = (profile.first_name + ' ' + profile.last_name).trim()
    }

    let fullNameLine = null
    if (fullName) {
      fullNameLine = <p className="text-body-secondary mb-1">{fullName}</p>
    }

    let mutualFriendsLine = null
    if (profile.mutual_friends !== null) {
      mutualFriendsLine = (
        <p className="text-body-secondary mb-1">Mutual friends: {profile.mutual_friends}</p>
      )
    }

    let statusLine = null
    if (onlineUserIds) {
      let statusIconClass = 'bi bi-circle-fill text-secondary'
      let statusLabel = 'Offline'
      if (onlineUserIds.has(profile.id)) {
        statusIconClass = 'bi bi-circle-fill text-success'
        statusLabel = 'Online'
      }
      statusLine = (
        <p className="mb-1">
          <i className={statusIconClass} style={{ fontSize: '0.6rem' }}></i> {statusLabel}
        </p>
      )
    }

    let mutualitySelect = null
    if (profile.mutual_friends !== null) {
      mutualitySelect = (
        <Form.Select
          name="mutuality"
          size="sm"
          value={mutuality}
          onChange={handleMutualityChange}
          aria-label="Filter friends"
        >
          <option value="all">All friends</option>
          <option value="mutual">Mutual friends</option>
          <option value="not_mutual">Not mutual friends</option>
        </Form.Select>
      )
    }

    const sortSelect = (
      <Form.Select
        name="sort"
        size="sm"
        value={sort}
        onChange={handleSortChange}
        aria-label="Sort friends"
      >
        <option value="">Your friends first</option>
        <option value="username">Name A-Z</option>
        <option value="-username">Name Z-A</option>
      </Form.Select>
    )

    let emptyLabel = 'No friends yet.'
    if (friendsTerm) {
      emptyLabel = 'No matching friends.'
    } else if (mutuality === 'mutual') {
      emptyLabel = 'No mutual friends.'
    } else if (mutuality === 'not_mutual') {
      emptyLabel = 'No other friends.'
    }

    const friendsSection = (
      <div className="w-100 mb-2">
        <h6 className="mb-2">Friends</h6>
        <SearchBox
          value={friendsTerm}
          onChange={setFriendsTerm}
          onSubmit={handleFriendsSearch}
          placeholder="Search friends…"
        />
        <div className="d-flex gap-2 mb-2">
          {mutualitySelect}
          {sortSelect}
        </div>
        <ListGroup className="mb-2">
          {friends.length === 0 && (
            <ListGroup.Item className="text-body-secondary">{emptyLabel}</ListGroup.Item>
          )}
          {friends.map((friend) => (
            <ListGroup.Item key={friend.id} className="d-flex justify-content-between align-items-center gap-2">
              <span className="text-truncate">{friend.username}</span>
              {renderFriendAction(friend)}
            </ListGroup.Item>
          ))}
        </ListGroup>
        <ListPagination
          page={friendsPage}
          totalPages={Math.ceil(friendsCount / FRIENDS_PAGE_SIZE)}
          onChange={(page) => fetchFriends(page)}
        />
      </div>
    )

    profileContent = (
      <div className="d-flex flex-column align-items-center">
        <img
          src={'/api/avatars/' + profile.username + '/?v=' + avatarVersion}
          alt={profile.username + "'s avatar"}
          width={96}
          height={96}
          className="rounded-circle mb-3"
        />
        <h5 className="accent-neon mb-1 text-truncate mw-100">{profile.username}</h5>
        {statusLine}
        {fullNameLine}
        {mutualFriendsLine}
        <PlayerStats stats={stats} />
        {friendsSection}
      </div>
    )
  }

  return (
    <Modal show={username !== null} onHide={onClose}>
      <Modal.Header closeButton>
        <Modal.Title>Profile</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {errorAlert}
        {profileContent}
      </Modal.Body>
    </Modal>
  )
}