import type { BaseQueryFn } from '@reduxjs/toolkit/query'
import axios from 'axios'
import type { AxiosRequestConfig } from 'axios'
import type { ApiError } from '../types/shipment'
import { axiosInstance } from './axios'

export interface AxiosBaseQueryArgs {
  url: string
  method?: AxiosRequestConfig['method']
  data?: AxiosRequestConfig['data']
  params?: AxiosRequestConfig['params']
  headers?: AxiosRequestConfig['headers']
}

const axiosBaseQuery =
  (): BaseQueryFn<AxiosBaseQueryArgs, unknown, ApiError> =>
  async ({ url, method = 'GET', data, params, headers }) => {
    try {
      const result = await axiosInstance({
        url,
        method,
        data,
        params,
        headers,
      })
      return { data: result.data }
    } catch (axiosError) {
      if (axios.isAxiosError(axiosError)) {
        if (axiosError.code === 'ECONNABORTED') {
          return {
            error: {
              status: 'TIMEOUT_ERROR',
              data: { message: 'Request timed out. Please try again.' },
            },
          }
        }

        if (!axiosError.response) {
          return {
            error: {
              status: 'FETCH_ERROR',
              data: {
                message:
                  axiosError.message ||
                  'Network error. Check your internet connection.',
              },
            },
          }
        }

        return {
          error: {
            status: axiosError.response.status,
            data: {
              message:
                (axiosError.response.data as { message?: string } | undefined)
                  ?.message ||
                `Request failed with status ${axiosError.response.status}.`,
              details: axiosError.response.data,
            },
          },
        }
      }

      return {
        error: {
          status: 'FETCH_ERROR',
          data: { message: 'An unexpected error occurred while fetching data.' },
        },
      }
    }
  }

export default axiosBaseQuery
