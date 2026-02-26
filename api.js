import fs from 'fs/promises';
import path from 'path';

import{
    AUTH_ENDPOINTS,
    AUTH_MESSAGES,
    EMAIL_RULES,
    LOGIN_LOCK_RULES,
    PASSWORD_RULES,
    IP_RULES,
} from './src/javascript/configs';

const LOGIN_FREE_ATTEMPTS = LOGIN_LOCK_RULES.freeAttempts
const LOGIN_BASE_LOCK_SECONDS = LOGIN_LOCK_RULES.baseLockSeconds
const LOGIN_MAX_LOCK_SECONDS = LOGIN_LOCK_RULES.maxLockSeconds

function getUserPath() {
    return path.resolve(process.cwd(), 'users.json')
}

async function readUsers() {
    const userPath = getUserPath()
    const fileContent = await fs.readFile(userPath, 'utf-8')
    return JSON.parse(fileContent)
}

async function writeUsers(users) {
    const userPath = getUserPath()
    await fs.writeFile(userPath, JSON.stringify(users, null, 2), 'utf-8')
}

function readJsonBody(req) {
    return new Promise((resolve, reject) => {
        let body = ''
        req.on('data', chunk => {
            body += chunk
        })
        req.on('end', () => {
            try {
                const json = JSON.parse(body)
                resolve(json)
            } catch (error) {
                reject(error)
            }
        })
        req.on('error', error => {
            reject(error)
        })
    })
}

function sendJsonResponse(res, statusCode, data) {
    res.statusCode = statusCode
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(data))
}

function getClientIp(req) {
    const testIp = req.headers[IP_RULES.testIpHeader]
    if (typeof testIp === 'string' && testIp.trim()) {
        return testIp.trim()
    }

    const forwardedFor = req.headers[IP_RULES.forwardedForHeader]
    if (typeof forwardedFor === 'string' && forwardedFor.trim()) {
        return forwardedFor.split(',')[0].trim()
    }

    return req.socket.remoteAddress || 'unknown'
}

export function createApiHandler() {
    const loginAttemptsByIp = new Map()

    function getIpState(ip) {
        if (!loginAttemptsByIp.has(ip)) {
            loginAttemptsByIp.set(ip, {
                failedAttempts: 0,
                lockUntil: null,
            })
        }
        return loginAttemptsByIp.get(ip)
    }

    return {
        name: 'api-handler',
        configureServer(server) {
            // LOGIN endpoint: validates credentials and applies IP-based lockout
            server.middlewares.use(AUTH_ENDPOINTS.login, async (req, res) => {
                if (req.method !== 'POST') {
                    sendJsonResponse(res, 405, { message: AUTH_MESSAGES.methodNotAllowed })
                    return
                }

                try {
                    const body = await readJsonBody(req)
                    const email = String(body.email || '').trim()
                    const password = String(body.password || '')

                    if (!email || !password) {
                        sendJsonResponse(res, 400, { message: AUTH_MESSAGES.requiredCredentials })
                        return
                    }

                    if (!EMAIL_RULES.regex.test(email)) {
                        sendJsonResponse(res, 400, { message: AUTH_MESSAGES.invalidEmailFormat })
                        return
                    }

                    if (password.length < PASSWORD_RULES.minLength) {
                        sendJsonResponse(res, 400, { message: AUTH_MESSAGES.passwordMinLength(PASSWORD_RULES.minLength) })
                        return
                    }

                    // Determine client IP (prefer body.ip from client, fallback to headers/socket)
                    const bodyIp = typeof body.ip === 'string' ? body.ip.trim() : ''
                    const clientIp = bodyIp || getClientIp(req)
                    const ipState = getIpState(clientIp)
                    const now = Date.now()

                    if (ipState.lockUntil && ipState.lockUntil > now) {
                        const remainingSeconds = Math.ceil((ipState.lockUntil - now) / 1000)
                        sendJsonResponse(res, 429, {
                            message: AUTH_MESSAGES.tooManyAttemptsByIp(remainingSeconds),
                            ip: clientIp,
                            remainingSeconds,
                        })
                        return
                    }

                    const users = await readUsers()
                    const userList = Object.values(users)
                    const user = userList.find(user => user.email.toLowerCase() === email.toLowerCase())

                    if (!user || user.password !== password) {
                        ipState.failedAttempts += 1

                        if (ipState.failedAttempts >= LOGIN_FREE_ATTEMPTS) {
                            const secMultiplier = ipState.failedAttempts - LOGIN_FREE_ATTEMPTS + 1
                            const lockSeconds = Math.min(LOGIN_BASE_LOCK_SECONDS * secMultiplier, LOGIN_MAX_LOCK_SECONDS)
                            ipState.lockUntil = now + lockSeconds * 1000
                            sendJsonResponse(res, 429, {
                                message: AUTH_MESSAGES.ipLockedFor(lockSeconds),
                                ip: clientIp,
                                lockSeconds,
                                remainingSeconds: lockSeconds,
                            })
                            return
                        }

                        const attemptsLeft = LOGIN_FREE_ATTEMPTS - ipState.failedAttempts
                        if (attemptsLeft > 0) {
                            sendJsonResponse(res, 401, {
                                message: AUTH_MESSAGES.attemptsLeftBeforeIpLock(attemptsLeft),
                                ip: clientIp,
                            })
                            return
                        }

                    	// Fallback invalid credentials message
                        sendJsonResponse(res, 401, { message: AUTH_MESSAGES.invalidEmailOrPassword, ip: clientIp })
                        return
                    }

                    // Successful login: reset IP state
                    ipState.failedAttempts = 0
                    ipState.lockUntil = null
                    sendJsonResponse(res, 200, { message: AUTH_MESSAGES.loginSuccessful, ip: clientIp })
                } catch {
                    sendJsonResponse(res, 500, { message: AUTH_MESSAGES.validateLoginFailed })
                }
            })

            // REGISTER endpoint: creates a new user without lockout logic
            server.middlewares.use(AUTH_ENDPOINTS.register, async (req, res) => {
                if (req.method !== 'POST') {
                    sendJsonResponse(res, 405, { message: AUTH_MESSAGES.methodNotAllowed })
                    return
                }

                try {
                    const body = await readJsonBody(req)
                    const email = String(body.email || '').trim()
                    const password = String(body.password || '')

                    if (!email || !password) {
                        sendJsonResponse(res, 400, { message: AUTH_MESSAGES.requiredCredentials })
                        return
                    }

                    if (!EMAIL_RULES.regex.test(email)) {
                        sendJsonResponse(res, 400, { message: AUTH_MESSAGES.invalidEmailFormat })
                        return
                    }

                    if (password.length < PASSWORD_RULES.minLength) {
                        sendJsonResponse(res, 400, { message: AUTH_MESSAGES.passwordMinLength(PASSWORD_RULES.minLength) })
                        return
                    }

                    const users = await readUsers()
                    const userList = Object.values(users)
                    const emailExists = userList.some(user => user.email.toLowerCase() === email.toLowerCase())

                    if (emailExists) {
                        sendJsonResponse(res, 409, { message: AUTH_MESSAGES.emailAlreadyExists })
                        return
                    }

                    const existingKeys = Object.keys(users)
                    const newUserId = existingKeys.length + 1
                    const nextUserKey = `user${newUserId}`
                    users[nextUserKey] = { email, password }
                    await writeUsers(users)

                    sendJsonResponse(res, 201, { message: AUTH_MESSAGES.userCreated })
                } catch {
                    sendJsonResponse(res, 500, { message: AUTH_MESSAGES.registerFailed })
                }
            })
        },
    }
}