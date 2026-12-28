import { useEffect, useState } from "react"

/** Returns `value` after it has stopped changing for `delay` ms. */
export const useDebounce = <T>(value: T, delay = 300): T => {
    const [debounced, setDebounced] = useState<T>(value);
    useEffect(() => {
        const timer = setTimeout(() => setDebounced(value), delay)
        return () => clearTimeout(timer)
    }, [delay, value])

    return debounced;
}
