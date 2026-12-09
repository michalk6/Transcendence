const MIN_PASSWORD_LENGTH = 8

export function checkRequired(value) {
  if (value.trim() === '') {
    return 'This field may not be blank.'
  }
  return null
}

export function checkEmail(value) {
  if (value.trim() === '') {
    return 'This field may not be blank.'
  }
  if (!/^\S+@\S+\.\S+$/.test(value.trim())) {
    return 'Enter a valid email address.'
  }
  return null
}

export function checkNewPassword(value) {
  if (value.trim() === '') {
    return 'This field may not be blank.'
  }
  if (value.length < MIN_PASSWORD_LENGTH) {
    return 'This password is too short. It must contain at least ' + MIN_PASSWORD_LENGTH + ' characters.'
  }
  return null
}

export function checkRepeatPassword(password, repeatPassword) {
  if (repeatPassword.trim() === '') {
    return 'This field may not be blank.'
  }
  if (password !== repeatPassword) {
    return 'Passwords do not match.'
  }
  return null
}

export function checkUsername(value) {
  if (value.trim() === '') {
    return 'This field may not be blank.'
  }
  if (!/^[\p{L}\p{N}_.@+-]+$/u.test(value)) {
    return 'Enter a valid username. This value may contain only letters, numbers, and @/./+/-/_ characters.'
  }
  return null
}
