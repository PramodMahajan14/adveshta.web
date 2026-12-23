export const queryKeys = {

    //#region  Dropdowns

    dropdowns: {
        root: ["dropdrown"] as const,
        itemCategory: (search?: string) => ["dropdown", "itemcategory", search] as const,
    }
    //#endregion
} as const;