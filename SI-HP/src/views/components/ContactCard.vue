<template>
    <component
        :is="url ? 'a' : 'div'"
        :href="url || undefined"
        :target="external ? '_blank' : undefined"
        :rel="external ? 'noopener noreferrer' : undefined"
        class="contact-card"
        :class="{ 'contact-card--static': !url }"
    >
        <img :src="icon" alt="" class="contact-icon" />

        <div class="contact-title">{{ title }}</div>
        <div class="contact-id">{{ id }}</div>
        <div v-if="note" class="contact-note">{{ note }}</div>
    </component>
</template>

<script setup lang="ts">
    import { computed } from 'vue'

    const props = defineProps<{
        icon: string
        title: string
        id: string
        url?: string
        note?: string
    }>()

    const external = computed(() => Boolean(props.url && !props.url.startsWith('mailto:')))
</script>

<style scoped>
    .contact-card {
        width: 260px;
        padding: 20px;
        border: 1px solid #e5e7eb;
        border-radius: 12px;
        text-decoration: none;
        color: #000;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        background: #fff;
        transition: 0.2s ease;
    }

    .contact-card:hover {
        transform: translateY(-4px);
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
    }

    .contact-card--static {
        cursor: default;
        background: #f9fafb;
    }

    .contact-card--static:hover {
        transform: none;
        box-shadow: none;
    }

    .contact-icon {
        width: 48px;
        height: 48px;
        object-fit: contain;
    }

    .contact-title {
        font-size: 1.2rem;
        font-weight: 600;
    }

    .contact-id {
        font-size: 0.95rem;
        color: #4b5563;
    }

    .contact-note {
        max-width: 220px;
        color: #6b7280;
        font-size: 0.78rem;
        line-height: 1.5;
        text-align: center;
    }
</style>
