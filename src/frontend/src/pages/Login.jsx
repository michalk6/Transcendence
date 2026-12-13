import { useRef, useState } from 'react'
import Form from 'react-bootstrap/Form'
import Button from 'react-bootstrap/Button'
import Alert from 'react-bootstrap/Alert'
import AuthCard from '../components/AuthCard'
import { checkRequired } from '../validation'

export default function Login({ onNavigate, onAuthed }) {
  const usernameRef = useRef(null)
  const passwordRef = useRef(null)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const username = usernameRef.current.value
    const password = passwordRef.current.value

    setErrors({})
    setFormError('')

    const usernameError = checkRequired(username)
    const passwordError = checkRequired(password)
    if (usernameError || passwordError) {
      setErrors({ username: usernameError, password: passwordError })
      return
    }

    setSubmitting(true)

    const response = await fetch('/api/auth/login/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    })

    if (response.status === 403 || response.status === 429) {
      const data = await response.json()
      setFormError(data.detail)
    } else if (!response.ok) {
      setFormError('Invalid username or password')
    } else {
      const meResponse = await fetch('/api/users/me/')
      const user = await meResponse.json()
      onAuthed(user)
    }

    setSubmitting(false)
  }

  let errorAlert = null
  if (formError) {
    errorAlert = <Alert variant="danger">{formError}</Alert>
  }

  return (
    <AuthCard 
      title="Sign in"
      onNavigate={onNavigate}
      footer={
        <>
          No account yet?{' '}
          <a href="#" className="accent-neon"
            onClick={(event) => {
              event.preventDefault()
              if (onNavigate) {
                onNavigate('register')
              }
            }}
          >
            Sign up
          </a>
        </>
      }
    >
      {errorAlert}

      <Form onSubmit={handleSubmit}>
        <Form.Group className="mb-3" controlId="login-username">
          <Form.Label>Username or email</Form.Label>
          <Form.Control
            ref={usernameRef}
            name="username"
            isInvalid={Boolean(errors.username)}
            autoComplete="username"
          />
          <Form.Control.Feedback type="invalid">{errors.username}</Form.Control.Feedback>
        </Form.Group>

        <Form.Group className="mb-4" controlId="login-password">
          <Form.Label>Password</Form.Label>
          <Form.Control
            ref={passwordRef}
            type="password"
            name="password"
            isInvalid={Boolean(errors.password)}
            autoComplete="current-password"
          />
          <Form.Control.Feedback type="invalid">{errors.password}</Form.Control.Feedback>
        </Form.Group>

        <Button type="submit" className="btn-register w-100" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </Form>
    </AuthCard>
  )
}
