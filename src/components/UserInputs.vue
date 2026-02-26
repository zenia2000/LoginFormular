<template>
    <input
    :value="email"
        :disabled="disabled"
    type="email"
    placeholder="Email"
    @input="onEmailInput"
  />
  <input
    :value="password"
        :disabled="disabled"
    type="password"
    placeholder="Password"
    @input="onPasswordInput"
/>
  <button
    :disabled="buttonDisabled"
    @click="$emit('submit')"
  >
    {{ submitLabel }}
  </button>
</template>

<script setup>
const props = defineProps({
 email: {
    type: String,
    default: '',
  },
  password: {
    type: String,
    default: '',
  },
  submitLabel: {
    type: String,
    default: 'Submit',
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  buttonDisabled: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:email', 'update:password', 'submit']);

function onEmailInput(event) {
  emit('update:email', event.target.value);
}

function onPasswordInput(event) {
  emit('update:password', event.target.value);
}
</script>