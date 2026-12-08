import apiClient from './client';
import type { ApiLocale } from '@/core/i18n/apiLocale';
import type { ApiResponse } from './types';

/** DestinationRead — list item (GET /destinations). */
export interface Destination {
    id: string;
    country: string;
    city: string;
    imageUrl: string | null;
    summary: string | null;
}

export interface DestinationFacts {
    language?: string | null;
    currency?: string | null;
    climate?: string | null;
    visaRequired?: boolean | null;
    internationalStudents?: number | null;
}

/** DestinationDetail — GET /destinations/{id}. */
export interface DestinationDetail extends Destination {
    facts: DestinationFacts | null;
    hasBudget: boolean;
    hasGuide: boolean;
}

export type BudgetCategoryKey = 'housing' | 'food' | 'transport' | 'leisure';

/** `standard` is the reference data; `economy` and `comfort` scale each category (no AI). */
export type BudgetLifestyle = 'economy' | 'standard' | 'comfort';

export interface BudgetCategory {
    key: BudgetCategoryKey;
    label: string;
    amountMin: number;
    amountMax: number;
    currency: string;
}

/** Monthly cost of living (GET /destinations/{id}/budget). */
export interface BudgetEstimate {
    destinationId: string;
    city: string;
    country: string;
    lifestyle: BudgetLifestyle;
    monthlyTotalMin: number;
    monthlyTotalMax: number;
    currency: string;
    breakdown: BudgetCategory[];
    tips: string[];
}

export interface GuideStep {
    title: string;
    description: string;
    timing: string;
}

/** Origin of one part of the guide. */
export type GuidePartSource = 'curated' | 'ai';

export interface GuideSection {
    key: string;
    title: string;
    content: string;
    source: GuidePartSource;
}

/** Where the guide text comes from: the curated seed, the stored AI guide, or both. */
export type GuideSource = 'curated' | 'mixed' | 'ai';

/** Destination guide (GET /destinations/{id}/guide). */
export interface DestinationGuide {
    destinationId: string;
    city: string;
    country: string;
    /** Language actually served (French when the requested one is not available). */
    locale: ApiLocale;
    source: GuideSource;
    sections: GuideSection[];
    tips: string[];
    keySteps: GuideStep[];
    keyStepsSource: GuidePartSource | null;
    /** AI parts exist but are kept for Premium accounts. */
    aiLocked: boolean;
    emergencyContacts: Record<string, string>;
    usefulApps: string[];
}

export const getDestinations = (query?: string) =>
    apiClient.get<ApiResponse<Destination[]>>('/destinations', { params: query ? { query } : undefined });

export const getDestination = (id: string) =>
    apiClient.get<ApiResponse<DestinationDetail>>(`/destinations/${id}`);

export const getDestinationBudget = (id: string, lifestyle: BudgetLifestyle) =>
    apiClient.get<ApiResponse<BudgetEstimate>>(`/destinations/${id}/budget`, { params: { lifestyle } });

/** Saving and cultural tips (GET /destinations/{id}/tips), empty lists when none exist. */
export interface DestinationTips {
    locale: ApiLocale;
    saving: string[];
    cultural: string[];
    /** AI tips exist but are kept for Premium accounts. */
    aiLocked: boolean;
}

export const getDestinationGuide = (id: string, locale: ApiLocale) =>
    apiClient.get<ApiResponse<DestinationGuide>>(`/destinations/${id}/guide`, { params: { locale } });

export const getDestinationTips = (id: string, locale: ApiLocale) =>
    apiClient.get<ApiResponse<DestinationTips>>(`/destinations/${id}/tips`, { params: { locale } });
