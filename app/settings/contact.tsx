import React, { useRef, useState } from 'react';
import {
    Animated,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import AppScreen from '@/components/layout/AppScreen';
import AppButton from '@/components/ui/AppButton';
import AppInput from '@/components/ui/AppInput';
import { theme } from '@/theme';
import { useTranslation } from 'react-i18next';

const FORMSPREE_URL = 'https://formspree.io/f/xqegrobq';

const TOPICS = [
    { id: 'bug', icon: '🐛' },
    { id: 'feature', icon: '💡' },
    { id: 'general', icon: '💬' },
    { id: 'other', icon: '📎' },
] as const;

type TopicId = (typeof TOPICS)[number]['id'];
type FeedbackState = 'idle' | 'success' | 'error';

export default function ContactScreen() {
    const { t } = useTranslation();
    const [topic, setTopic] = useState<TopicId>('general');
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [sending, setSending] = useState(false);
    const [feedback, setFeedback] = useState<FeedbackState>('idle');

    const feedbackScale = useRef(new Animated.Value(0.85)).current;
    const feedbackOpacity = useRef(new Animated.Value(0)).current;

    const showFeedback = (state: FeedbackState) => {
        setFeedback(state);
        feedbackScale.setValue(0.85);
        feedbackOpacity.setValue(0);
        Animated.parallel([
            Animated.spring(feedbackScale, {
                toValue: 1,
                useNativeDriver: true,
                speed: 14,
                bounciness: 7,
            }),
            Animated.timing(feedbackOpacity, {
                toValue: 1,
                duration: 260,
                useNativeDriver: true,
            }),
        ]).start();
    };

    const onSend = async () => {
        setSending(true);
        setFeedback('idle');

        try {
            const res = await fetch(FORMSPREE_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                },
                body: JSON.stringify({
                    topic: t(`contact.topics.${topic}`),
                    email: email.trim() || 'Not provided',
                    message: message.trim(),
                }),
            });

            if (res.ok) {
                showFeedback('success');
            } else {
                throw new Error('Server error');
            }
        } catch {
            showFeedback('error');
        } finally {
            setSending(false);
        }
    };

    const onReset = () => {
        setFeedback('idle');
        setMessage('');
        setEmail('');
        setTopic('general');
    };

    // ── Success ekranı ──────────────────────────────────────────────────────
    if (feedback === 'success') {
        return (
            <AppScreen>
                <View style={styles.feedbackContainer}>
                    <Animated.View
                        style={[
                            styles.feedbackCard,
                            styles.successCard,
                            { transform: [{ scale: feedbackScale }], opacity: feedbackOpacity },
                        ]}
                    >
                        <View style={[styles.feedbackIconWrap, styles.successIconWrap]}>
                            <Ionicons name="checkmark-circle" size={36} color="#22C55E" />
                        </View>

                        <Text style={styles.feedbackTitle}>{t('contact.success.title')}</Text>
                        <Text style={styles.feedbackSubtitle}>
                            {t('contact.success.subtitle')}
                        </Text>

                        <View style={styles.feedbackActions}>
                            <AppButton
                                title={t('contact.success.backButton')}
                                onPress={() => router.back()}
                            />
                            <AppButton
                                title={t('contact.success.sendAnother')}
                                variant="secondary"
                                onPress={onReset}
                                style={{ marginTop: theme.spacing.sm }}
                            />
                        </View>
                    </Animated.View>
                </View>
            </AppScreen>
        );
    }

    // ── Form (idle / error) ─────────────────────────────────────────────────
    return (
        <AppScreen>
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Back */}
                    <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => router.back()}
                        style={styles.backRow}
                    >
                        <Ionicons name="chevron-back" size={18} color={theme.colors.textMuted} />
                        <Text style={styles.backText}>{t('contact.backToSettings')}</Text>
                    </TouchableOpacity>

                    {/* Error banner */}
                    {feedback === 'error' && (
                        <Animated.View
                            style={[
                                styles.errorBanner,
                                { transform: [{ scale: feedbackScale }], opacity: feedbackOpacity },
                            ]}
                        >
                            <View style={styles.errorBannerLeft}>
                                <Ionicons name="alert-circle" size={18} color="#EF4444" />
                                <View>
                                    <Text style={styles.errorBannerTitle}>{t('contact.errorBanner.title')}</Text>
                                    <Text style={styles.errorBannerText}>
                                        {t('contact.errorBanner.text')}
                                    </Text>
                                </View>
                            </View>
                            <TouchableOpacity onPress={() => setFeedback('idle')}>
                                <Ionicons name="close" size={18} color={theme.colors.textMuted} />
                            </TouchableOpacity>
                        </Animated.View>
                    )}

                    {/* Header */}
                    <View style={styles.header}>
                        <View style={styles.headerIconWrap}>
                            <Ionicons name="mail-outline" size={22} color={theme.colors.primary} />
                        </View>
                        <Text style={styles.title}>{t('contact.header.title')}</Text>
                        <Text style={styles.subtitle}>
                            {t('contact.header.subtitle')}
                        </Text>
                    </View>

                    {/* Topic */}
                    <View style={styles.section}>
                        <Text style={styles.label}>{t('contact.topicLabel')}</Text>
                        <View style={styles.topicGrid}>
                            {TOPICS.map((item) => (
                                <TouchableOpacity
                                    key={item.id}
                                    activeOpacity={0.8}
                                    style={[
                                        styles.topicChip,
                                        topic === item.id && styles.topicChipActive,
                                    ]}
                                    onPress={() => setTopic(item.id)}
                                >
                                    <Text
                                        style={[
                                            styles.topicChipText,
                                            topic === item.id && styles.topicChipTextActive,
                                        ]}
                                    >
                                        {item.icon}  {t(`contact.topics.${item.id}`)}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>

                    {/* Email */}
                    <View style={styles.section}>
                        <AppInput
                            label={t('contact.email.label')}
                            placeholder="you@example.com"
                            value={email}
                            onChangeText={setEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoCorrect={false}
                        />
                        <Text style={styles.hint}>{t('contact.email.hint')}</Text>
                    </View>

                    {/* Message */}
                    <View style={styles.section}>
                        <AppInput
                            label={t('contact.message.label')}
                            placeholder={t('contact.message.placeholder')}
                            value={message}
                            onChangeText={setMessage}
                            multiline
                            numberOfLines={5}
                            style={styles.textarea}
                        />
                        <Text style={styles.charCount}>{t('contact.message.charCount', { count: message.length })}</Text>
                    </View>

                    {/* Send */}
                    <AppButton
                        title={sending ? t('contact.sending') : t('contact.send')}
                        onPress={onSend}
                        loading={sending}
                        disabled={message.trim().length < 10}
                    />

                    <Text style={styles.footerNote}>
                        {t('contact.footerNote')}
                    </Text>
                </ScrollView>
            </KeyboardAvoidingView>
        </AppScreen>
    );
}

const styles = StyleSheet.create({
    content: {
        paddingTop: theme.spacing.md,
        paddingBottom: theme.spacing.xxl,
    },
    backRow: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        marginBottom: theme.spacing.lg,
    },
    backText: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.body,
        marginLeft: 4,
    },

    // Error banner
    errorBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: 'rgba(239,68,68,0.10)',
        borderWidth: 1,
        borderColor: 'rgba(239,68,68,0.30)',
        borderRadius: theme.radius.xl,
        padding: theme.spacing.md,
        marginBottom: theme.spacing.lg,
        gap: theme.spacing.sm,
    },
    errorBannerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.sm,
        flex: 1,
    },
    errorBannerTitle: {
        color: '#EF4444',
        fontSize: theme.typography.body,
        fontWeight: '700',
        marginBottom: 2,
    },
    errorBannerText: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.caption,
    },

    // Header
    header: {
        marginBottom: theme.spacing.xl,
    },
    headerIconWrap: {
        width: 48,
        height: 48,
        borderRadius: 999,
        backgroundColor: 'rgba(91,124,255,0.12)',
        borderWidth: 1,
        borderColor: 'rgba(91,124,255,0.22)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: theme.spacing.md,
    },
    title: {
        color: theme.colors.text,
        fontSize: 28,
        fontWeight: '900',
        letterSpacing: -0.5,
        marginBottom: theme.spacing.sm,
    },
    subtitle: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.body,
        lineHeight: 24,
    },

    // Form
    section: {
        marginBottom: theme.spacing.lg,
    },
    label: {
        color: theme.colors.text,
        fontSize: theme.typography.body,
        fontWeight: '600',
        marginBottom: theme.spacing.sm,
    },
    topicGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: theme.spacing.sm,
    },
    topicChip: {
        backgroundColor: theme.colors.surface,
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.pill,
        paddingHorizontal: 14,
        paddingVertical: 10,
    },
    topicChipActive: {
        backgroundColor: 'rgba(91,124,255,0.12)',
        borderColor: theme.colors.primary,
    },
    topicChipText: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.caption,
        fontWeight: '700',
    },
    topicChipTextActive: {
        color: theme.colors.primary,
    },
    hint: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.caption,
        marginTop: 6,
    },
    textarea: {
        minHeight: 120,
        textAlignVertical: 'top',
        paddingTop: 14,
    },
    charCount: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.caption,
        textAlign: 'right',
        marginTop: 6,
    },
    footerNote: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.caption,
        textAlign: 'center',
        marginTop: theme.spacing.lg,
    },

    // Feedback (success) ekranı
    feedbackContainer: {
        flex: 1,
        justifyContent: 'center',
    },
    feedbackCard: {
        borderRadius: theme.radius.xxl,
        padding: theme.spacing.xl,
        borderWidth: 1,
        alignItems: 'center',
        ...theme.shadow.card,
    },
    successCard: {
        backgroundColor: theme.colors.surface,
        borderColor: 'rgba(34,197,94,0.25)',
    },
    feedbackIconWrap: {
        width: 72,
        height: 72,
        borderRadius: 999,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: theme.spacing.lg,
    },
    successIconWrap: {
        backgroundColor: 'rgba(34,197,94,0.12)',
        borderWidth: 1,
        borderColor: 'rgba(34,197,94,0.25)',
    },
    feedbackTitle: {
        color: theme.colors.text,
        fontSize: 24,
        fontWeight: '900',
        letterSpacing: -0.3,
        marginBottom: theme.spacing.sm,
        textAlign: 'center',
    },
    feedbackSubtitle: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.body,
        lineHeight: 24,
        textAlign: 'center',
        marginBottom: theme.spacing.xl,
    },
    feedbackActions: {
        width: '100%',
    },
});