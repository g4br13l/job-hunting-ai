import {
  suffixErrResBT,
  suffixOkResBT,
} from './BrandedTypes'
import type { AnyResBT, ErrResBT, ErrT, OkResBT } from './BrandedTypes'



export function isNotNullObj(val: unknown): val is object {
  return typeof val === 'object' && val !== null
}

export function hasProp<
  T extends object,
  TP extends string,
>(obj: T, prop: TP): obj is T & Record<TP, unknown> {
  return prop in obj
}

export function isObjWithProp<
  T,
  TP extends string,
>(obj: T, prop: TP): obj is T & Record<TP, unknown> {
  return (
    isNotNullObj(obj) && hasProp(obj, prop)
  )
}



export function isResBT(res: unknown): res is AnyResBT {
  return (
    isObjWithProp(res, '_brand') &&
    isObjWithProp(res._brand, 'brand') &&
    isObjWithProp(res._brand, 'ok') &&
    isObjWithProp(res._brand, 'tags')
  )
}


type ExtractOkT<T> = T extends { readonly _brand: { readonly ok: true } } ? T : never
type ExtractErrT<T> = T extends { readonly _brand: { readonly ok: false } } ? T : never

export function isOkRes<T>(res: T): res is ExtractOkT<T> {
  return isResBT(res) && res._brand.ok
}


export function isErrRes<T>(res: T): res is ExtractErrT<T> {
  return isResBT(res) && !res._brand.ok
}



export function makeOkRes<
  T,
  TBrand extends string = string,
  TTags extends string[] = string[],
>(
  value: T,
  brand: TBrand = suffixOkResBT as TBrand,
  tags: TTags = ['success'] as TTags,
): OkResBT<T, TBrand, TTags> {
  return {
    value,
    _brand: {
      brand,
      ok: true as const,
      tags,
      errors: undefined,
    },
  } as OkResBT<T, TBrand, TTags>
}


export function makeErrRes<
  TValue,
  TBrand extends string = string,
  TTags extends string[] = string[],
  TErrors extends ErrT[] = ErrT[],
>(
  value: TValue,
  brand: TBrand = suffixErrResBT as TBrand,
  errors: TErrors = [{ name: '', msg: '', trace: '' }] as TErrors,
  tags: TTags = ['error'] as TTags,
): ErrResBT<TValue, TBrand, TTags, TErrors> {
  return {
    value,
    _brand: {
      brand,
      ok: false as const,
      tags,
      errors: errors,
    },
  } // as ErrResBT<TValue, TBrand, TTags, TErrors>
}
