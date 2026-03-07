// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import {
    autoUpdate,
    FloatingPortal,
    offset as offsetMiddleware,
    size,
    useClick,
    useDismiss,
    useFloating,
    useInteractions,
    useListNavigation,
    useRole,
    type Placement,
} from "@floating-ui/react";
import clsx from "clsx";
import { memo, useRef, useState } from "react";

import "./select.scss";

export interface SelectOption<T = string> {
    value: T;
    label: string;
    icon?: string | React.ReactNode;
    disabled?: boolean;
}

export interface SelectProps<T = string> {
    value: T;
    options: SelectOption<T>[];
    onChange: (value: T) => void;
    placeholder?: string;
    disabled?: boolean;
    className?: string;
    "data-testid"?: string;
    placement?: Placement;
}

function SelectComponent<T extends string | number = string>(props: SelectProps<T>) {
    const {
        value,
        options,
        onChange,
        placeholder = "Select...",
        disabled = false,
        className,
        "data-testid": dataTestId,
        placement = "bottom-start",
    } = props;

    const [isOpen, setIsOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState<number | null>(null);
    const [selectedIndex, setSelectedIndex] = useState<number>(() => {
        return options.findIndex((opt) => opt.value === value);
    });

    const listRef = useRef<(HTMLElement | null)[]>([]);

    const { refs, floatingStyles, context } = useFloating({
        placement,
        open: isOpen,
        onOpenChange: setIsOpen,
        whileElementsMounted: autoUpdate,
        middleware: [
            offsetMiddleware(5),
            size({
                apply({ rects, elements }) {
                    Object.assign(elements.floating.style, {
                        minWidth: `${rects.reference.width}px`,
                    });
                },
            }),
        ],
    });

    const click = useClick(context);
    const dismiss = useDismiss(context);
    const role = useRole(context, { role: "listbox" });
    const listNav = useListNavigation(context, {
        listRef,
        activeIndex,
        selectedIndex,
        onNavigate: setActiveIndex,
        loop: true,
    });

    const { getReferenceProps, getFloatingProps, getItemProps } = useInteractions([click, dismiss, role, listNav]);

    const handleSelect = (option: SelectOption<T>, index: number) => {
        if (option.disabled) return;
        onChange(option.value);
        setSelectedIndex(index);
        setIsOpen(false);
    };

    const selectedOption = options.find((opt) => opt.value === value);
    const displayText = selectedOption ? selectedOption.label : placeholder;

    return (
        <div className={clsx("select", className)} data-testid={dataTestId}>
            <button
                ref={refs.setReference}
                type="button"
                className={clsx("select__trigger", {
                    "select__trigger--open": isOpen,
                    "select__trigger--disabled": disabled,
                })}
                disabled={disabled}
                data-testid={dataTestId ? `${dataTestId}-trigger` : undefined}
                {...getReferenceProps()}
            >
                <span className="select__trigger-text">
                    {selectedOption?.icon && (
                        <span className="select__trigger-icon">
                            {typeof selectedOption.icon === "string" ? selectedOption.icon : selectedOption.icon}
                        </span>
                    )}
                    {displayText}
                </span>
                <span className={clsx("select__trigger-arrow", { "select__trigger-arrow--open": isOpen })}>
                    <i className="fa-sharp fa-solid fa-chevron-down"></i>
                </span>
            </button>

            {isOpen && (
                <FloatingPortal>
                    <div
                        ref={refs.setFloating}
                        style={floatingStyles}
                        className="select__content"
                        data-testid={dataTestId ? `${dataTestId}-content` : undefined}
                        {...getFloatingProps()}
                    >
                        {options.map((option, index) => (
                            <div
                                key={String(option.value)}
                                ref={(node) => {
                                    listRef.current[index] = node;
                                }}
                                role="option"
                                aria-selected={option.value === value}
                                className={clsx("select__option", {
                                    "select__option--selected": option.value === value,
                                    "select__option--focused": activeIndex === index,
                                    "select__option--disabled": option.disabled,
                                })}
                                data-testid={dataTestId ? `${dataTestId}-option-${option.value}` : undefined}
                                {...getItemProps({
                                    onClick: () => handleSelect(option, index),
                                })}
                            >
                                {option.icon && (
                                    <span className="select__option-icon">
                                        {typeof option.icon === "string" ? option.icon : option.icon}
                                    </span>
                                )}
                                <span className="select__option-label">{option.label}</span>
                            </div>
                        ))}
                    </div>
                </FloatingPortal>
            )}
        </div>
    );
}

SelectComponent.displayName = "Select";

export const Select = memo(SelectComponent) as <T extends string | number = string>(
    props: SelectProps<T>
) => React.ReactElement;
