import { ref } from "vue";
import { AUTH_MESSAGES } from "./configs";
import { LOGIN_LOCK_RULES } from "./configs";

export function useLockout(rules = LOGIN_LOCK_RULES) {
  const { freeAttempts, baseLockSeconds, maxLockSeconds } = rules
  
    const isBlocked = ref(false)
  const remainingSeconds = ref(0)
  const failedAttempts = ref(0)
  let lockTimer = null

  function clearLockTimer() {
    if (lockTimer) {
      clearInterval(lockTimer)
      lockTimer = null
    }
    }

    function startLockout(lockDuration) {
        isBlocked.value = true
        remainingSeconds.value = lockDuration
        clearLockTimer()

        lockTimer = setInterval(() => {
            remainingSeconds.value -= 1
            if (remainingSeconds.value <= 0) {
                clearLockTimer()
                isBlocked.value = false
            }
        }, 1000)
    }

    function successReset() {
        failedAttempts.value = 0
    }

    function recordFailedAttempt(baseMessage = AUTH_MESSAGES.invalidEmailOrPassword) {
        failedAttempts.value += 1

        if (failedAttempts.value <= freeAttempts) {
            const attemptsLeft = freeAttempts - failedAttempts.value

            if (attemptsLeft > 0) {
                return AUTH_MESSAGES.attemptsLeftBeforeLock(baseMessage, attemptsLeft)
            }
            return AUTH_MESSAGES.nextAttemptTriggersLock(baseMessage)
        }
        const secMultiplier = failedAttempts.value - freeAttempts
        const lockDuration = Math.min(baseLockSeconds * secMultiplier, maxLockSeconds)
        startLockout(lockDuration)
        return AUTH_MESSAGES.lockedForSeconds(baseMessage, lockDuration)
    }

    function resetLockout() {
        clearLockTimer()
        isBlocked.value = false
        remainingSeconds.value = 0
        failedAttempts.value = 0
    }

    function dispose() {
        resetLockout()
    }

    return {
        isBlocked,
        remainingSeconds,
        successReset,
        recordFailedAttempt,
        resetLockout,
        dispose,
    }
}   
