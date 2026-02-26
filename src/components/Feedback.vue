<template>
  <p v-if="message">{{ message }}</p>
  <p v-if="isBlocked">Try again in {{ remainingSeconds }} seconds</p>
</template>

<script setup>
defineProps({
  message: {
    type: String,
    default: '',
  },
  isBlocked: {
    type: Boolean,
    default: false,
  },
  remainingSeconds: {
    type: Number,
    default: 0,
  },
})</script>