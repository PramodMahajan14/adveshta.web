import { Controller, type FieldValues } from "react-hook-form";
import type { FilePickerProps } from "./FilePicker.types";
import { useRef } from "react";
import { FileImage, Trash2 } from "lucide-react";

const FILE_TYPES: Record<string, string[]> = {
    FileImage: [
        "image/png",
        "image/jpg",
        "image/jpeg",
        "image/webp",
        "image/gif",
        "image/svg+xml",
    ],

    FileText: [
        "application/pdf",
        "text/plain",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],

    FileSpreadsheet: [
        "text/csv",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ],

    FileVideo: [
        "video/mp4",
        "video/webm",
        "video/quicktime",
    ],

    FileAudio: [
        "audio/mpeg",
        "audio/wav",
        "audio/aac",
    ],

    FileArchive: [
        "application/zip",
        "application/x-rar-compressed",
        "application/x-7z-compressed",
    ],
};



export const FilePicker = <T extends FieldValues>({ control, name, label, accept, disabled }: FilePickerProps<T>) => {


    const InputRef = useRef<HTMLInputElement>(null);

    return (
        <Controller
            control={control}
            name={name}
            render={({ field, fieldState }) => {

                const file = field.value as File | null;
                console.log("FIle :", file)
                return (
                    <div className="space-y-2">

                        {label && (
                            <label className="block text-sm font-mediun">{label}</label>
                        )}

                        <input
                            ref={InputRef}
                            type="file"
                            accept={accept}
                            disabled={disabled}
                            onChange={(event) => {
                                const selectedFile = event.target.files?.[0] ?? null;

                                field.onChange(selectedFile);
                                event.target.value = "";
                            }}
                            className="hidden"
                        />

                        {/* Input UI */}
                        {!file ? (
                            <div onClick={() => {
                                if (!disabled) InputRef.current?.click()
                            }} className="border-2 border-dash rounded-md p-6 text-center cursor-pointer">
                                <p className="text-sm font-medium">Click to select file</p>
                                <p className="text-xs text-gray-500 mt-1">Select file from your device</p>
                            </div>
                        )
                            : (
                                <div className="flex items-center justify-between  px-1 rounded-sm">

                                    <div className="min-w-0 space-x-2 flex items-center">
                                        <FileImage size={27} /> <div className=""><p className="text-sm  truncate"> {file.name}</p>

                                            <p className="text-xs">{(file.size / 1024 / 1024).toFixed(2)} MB</p></div>
                                    </div>

                                    <Trash2 size={18} className="hover:bg-gray-100 hover:rounded-sm   text-center  hover:text-danger cursor-pointer" aria-disabled={disabled} onClick={() => field.onChange(null)} />
                                </div>
                            )}

                        {fieldState.error && (
                            <p className="text-danger text-sm"> {fieldState.error.message}</p>
                        )}
                    </div>
                )
            }}


        />
    )
}