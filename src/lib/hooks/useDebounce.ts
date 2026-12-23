import { useEffect, useState } from "react"

export const useDebounce = <T>(search: T, delay = 2000): T => {
    const [searchTerm, setSearchTerm] = useState<T>(search);
    useEffect(() => {
        const interval = setTimeout(() => {
            setSearchTerm(search)
        }, delay);
        () => clearTimeout(interval)
    }, [delay, search])

    return searchTerm;
}

