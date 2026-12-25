import React from 'react';
import Muggu from './Muggu';

interface Props {
  title: string;
  text: string;
  /** Any number. */
  muggu: number;
  children?: React.ReactNode;
}

/** Shown where there is nothing yet, such as in an empty bag. */
export default function Empty({ title, text, muggu, children }: Props) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-8 text-center">
      <Muggu drawing={muggu} className="h-44 text-kumkum" />
      <h2 className="title-small mt-3">{title}</h2>
      <p className="mb-4 mt-1">{text}</p>
      {children}
    </div>
  );
}
