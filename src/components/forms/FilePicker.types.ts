import type {
    Control,
    FieldPath,
    FieldValues,
} from "react-hook-form";


export interface FilePickerProps<TFieldValues extends FieldValues, TTransformedValues = TFieldValues> {
    control: Control<TFieldValues,
        any,
        TTransformedValues>;
    name: FieldPath<TFieldValues>;
    label?: string;
    accept?: string;
    disabled?: boolean;
}