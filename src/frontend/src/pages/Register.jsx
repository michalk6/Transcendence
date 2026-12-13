import { useRef, useState } from 'react'
import Form from 'react-bootstrap/Form'
import Button from 'react-bootstrap/Button'
import Alert from 'react-bootstrap/Alert'
import { Link } from 'react-router-dom'
import AuthCard from '../components/AuthCard'
import { checkUsername, checkEmail, checkNewPassword, checkRepeatPassword } from '../validation'

export default function Register({ onNavigate, onAuthed }) {
  const usernameRef = useRef(null)
  const emailRef = useRef(null)
  const passwordRef = useRef(null)
  const repeatPasswordRef = useRef(null)
  const agreeRef = useRef(null)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const username = usernameRef.current.value
    const email = emailRef.current.value
    const password = passwordRef.current.value
    const repeatPassword = repeatPasswordRef.current.value

    setErrors({})
    setFormError('')

    const usernameError = checkUsername(username)
    const emailError = checkEmail(email)
    const passwordError = checkNewPassword(password)
    const repeatPasswordError = checkRepeatPassword(password, repeatPassword)
    if (usernameError || emailError || passwordError || repeatPasswordError) {
      setErrors({
        username: usernameError,
        email: emailError,
        password: passwordError,
        repeat_password: repeatPasswordError,
      })
      return
    }

    if (!agreeRef.current.checked) {
      setErrors({ agree: 'You must agree to the Terms of Service and Privacy Policy.' })
      return
    }

    setSubmitting(true)
    
    const response = await fetch('/api/auth/register/', {
      method: 'POST',
      headers: {'Content-Type': 'application/json',},
      body: JSON.stringify({ username, email, password, repeat_password: repeatPassword}),
    })

    const data = await response.json();

    if (!response.ok) {
      setErrors(data)
      if (typeof data.detail === 'string') {
        setFormError(data.detail)
      }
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
      title="Create an account"
      onNavigate={onNavigate}
      footer={
        <>
          Already have an account?{' '}
          <a
            href="#"
            className="accent-neon"
            onClick={(event) => {
              event.preventDefault()
              if (onNavigate) {
                onNavigate('login')
              }
            }}
          >
            Sign in
          </a>
        </>
      }
    >
      {errorAlert}

      <Form noValidate onSubmit={handleSubmit}>
        <Form.Group className="mb-3" controlId="register-username">
          <Form.Label>Username</Form.Label>
          <Form.Control
            ref={usernameRef}
            type="text"
            name="username"
            isInvalid={Boolean(errors.username)}
            autoComplete="username"
            maxLength={150}
          />
          <Form.Control.Feedback type="invalid">{errors.username}</Form.Control.Feedback>
        </Form.Group>

        <Form.Group className="mb-3" controlId="register-email">
          <Form.Label>Email</Form.Label>
          <Form.Control
            ref={emailRef}
            type="email"
            name="email"
            isInvalid={!!errors.email}
            autoComplete="email"
            maxLength={254}
          />
          <Form.Control.Feedback type="invalid">{errors.email}</Form.Control.Feedback>
        </Form.Group>

        <Form.Group className="mb-3" controlId="register-password">
          <Form.Label>Password</Form.Label>
          <Form.Control
            ref={passwordRef}
            type="password"
            name="password"
            isInvalid={!!errors.password}
            autoComplete="new-password"
          />
          <Form.Control.Feedback type="invalid">{errors.password}</Form.Control.Feedback>
        </Form.Group>

        <Form.Group className="mb-4" controlId="register-repeat-password">
          <Form.Label>Repeat password</Form.Label>
          <Form.Control
            ref={repeatPasswordRef}
            type="password"
            name="repeat_password"
            isInvalid={!!errors.repeat_password}
            autoComplete="new-password"
          />
          <Form.Control.Feedback type="invalid">{errors.repeat_password}</Form.Control.Feedback>
        </Form.Group>

        <Form.Group className="mb-4" controlId="register-agree">
          <Form.Check
            ref={agreeRef}
            type="checkbox"
            isInvalid={!!errors.agree}
            label={
              <>
                I have read and agree to the{' '}
                <Link to="/terms" className="accent-neon">Terms of Service</Link>
                {' '}and{' '}
                <Link to="/privacy" className="accent-neon">Privacy Policy</Link>.
              </>
            }
          />
          {errors.agree && (
            <div className="text-danger small mt-1">{errors.agree}</div>
          )}
        </Form.Group>

        <Button type="submit" className="btn-register w-100" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Sign up'}
        </Button>
      </Form>
    </AuthCard>
  )
}
