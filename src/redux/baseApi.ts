import { createApi } from '@reduxjs/toolkit/query/react'
import axiosBaseQuery from './axiosBaseQuery'
import { tagTypes } from './tagTypes'

export const baseApi = createApi({
  reducerPath: 'baseApi',
  baseQuery: axiosBaseQuery(),
  endpoints: () => ({}),
  tagTypes,
  refetchOnFocus: false,
  refetchOnReconnect: false,
})
