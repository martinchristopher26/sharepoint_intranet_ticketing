/**
 * Centralized Query String Parameter Parsing Utility
 * 
 * This module provides a React hook and utility functions for parsing URL query parameters.
 * It can be imported and used across multiple components and routes for consistent
 * parameter handling.
 * 
 * Usage:
 * 
 * In a React component:
 *   import { useSearchParams } from '../utils/queryParams';
 * 
 *   function MyComponent() {
 *     const { username, page } = useSearchParams();
 *     // Use the params...
 *   }
 * 
 * Outside React components:
 *   import { getQueryParam, getAllQueryParams } from '../utils/queryParams';
 * 
 *   const username = getQueryParam('username');
 *   const allParams = getAllQueryParams();
 */

import { useMemo } from 'react';

/**
 * Parse query string from URL
 * @param {string} search - The search string (window.location.search)
 * @returns {URLSearchParams} - URLSearchParams object
 */
export function parseQueryString(search = window.location.search) {
    return new URLSearchParams(search);
}

/**
 * Get a single query parameter value
 * @param {string} paramName - The parameter name to retrieve
 * @param {string} defaultValue - Default value if parameter not found
 * @returns {string|null} - The parameter value or default
 */
export function getQueryParam(paramName, defaultValue = null) {
    const params = parseQueryString();
    return params.get(paramName) || defaultValue;
}

/**
 * Get all query parameters as an object
 * @returns {Object} - Object with all query parameters
 */
export function getAllQueryParams() {
    const params = parseQueryString();
    const result = {};

    for (const [key, value] of params.entries()) {
        result[key] = value;
    }

    return result;
}

/**
 * Get multiple query parameters
 * @param {Array<string>} paramNames - Array of parameter names
 * @returns {Object} - Object with requested parameters
 */
export function getQueryParams(paramNames) {
    const params = parseQueryString();
    const result = {};

    paramNames.forEach(name => {
        result[name] = params.get(name) || null;
    });

    return result;
}

/**
 * Set or update query parameters in URL without page reload
 * @param {Object} params - Object with parameter key-value pairs
 * @param {boolean} replace - Whether to replace current history entry
 */
export function setQueryParams(params, replace = false) {
    const searchParams = parseQueryString();

    Object.entries(params).forEach(([key, value]) => {
        if (value === null || value === undefined) {
            searchParams.delete(key);
        } else {
            searchParams.set(key, value);
        }
    });

    const newUrl = `${window.location.pathname}?${searchParams.toString()}`;

    if (replace) {
        window.history.replaceState({}, '', newUrl);
    } else {
        window.history.pushState({}, '', newUrl);
    }
}

/**
 * React hook for accessing query parameters
 * Automatically updates when URL changes
 * 
 * @returns {Object} - Object containing all query parameters
 */
export function useSearchParams() {
    // Get current URL search params
    const search = window.location.search;

    // Memoize the parsed parameters to avoid re-parsing on every render
    const params = useMemo(() => {
        return getAllQueryParams();
    }, [search]);

    return params;
}

/**
 * React hook for a specific query parameter
 * @param {string} paramName - The parameter name
 * @param {string} defaultValue - Default value if not found
 * @returns {string|null} - The parameter value
 */
export function useQueryParam(paramName, defaultValue = null) {
    const search = window.location.search;

    const value = useMemo(() => {
        return getQueryParam(paramName, defaultValue);
    }, [paramName, defaultValue, search]);

    return value;
}

/**
 * Validate and sanitize query parameter
 * @param {string} value - The parameter value to validate
 * @param {string} type - Expected type ('string', 'number', 'boolean', 'email')
 * @returns {*} - Validated and converted value
 */
export function validateQueryParam(value, type = 'string') {
    if (!value) return null;

    switch (type) {
        case 'number':
            const num = Number(value);
            return isNaN(num) ? null : num;

        case 'boolean':
            return value.toLowerCase() === 'true';

        case 'email':
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            return emailRegex.test(value) ? value : null;

        case 'string':
        default:
            return String(value).trim();
    }
}

/**
 * Build a URL with query parameters
 * @param {string} baseUrl - The base URL
 * @param {Object} params - Object with query parameters
 * @returns {string} - Complete URL with query string
 */
export function buildUrlWithParams(baseUrl, params) {
    const url = new URL(baseUrl, window.location.origin);

    Object.entries(params).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
            url.searchParams.set(key, value);
        }
    });

    return url.toString();
}

export default {
    parseQueryString,
    getQueryParam,
    getAllQueryParams,
    getQueryParams,
    setQueryParams,
    useSearchParams,
    useQueryParam,
    validateQueryParam,
    buildUrlWithParams
};