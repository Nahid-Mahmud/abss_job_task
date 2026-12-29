import { baseApi } from "../../baseApi";
import type { DummyCartsResponse, DummyUsersResponse } from "../../../types/shipment";

export const shipmentsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getUsers: builder.query<DummyUsersResponse, number | void>({
      query: (limit = 25) => ({
        url: "/users",
        params: { limit },
      }),
      providesTags: ["User"],
    }),
    getCarts: builder.query<DummyCartsResponse, number | void>({
      query: (limit = 20) => ({
        url: "/carts",
        params: { limit },
      }),
      providesTags: ["Cart"],
    }),
  }),
});

export const { useGetUsersQuery, useGetCartsQuery, useLazyGetUsersQuery, useLazyGetCartsQuery } = shipmentsApi;
