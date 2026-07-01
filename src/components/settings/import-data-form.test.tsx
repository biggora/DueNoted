import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ImportDataForm } from './import-data-form';

const { mockImportData, mockToastError } = vi.hoisted(() => ({
  mockImportData: vi.fn(),
  mockToastError: vi.fn(),
}));

vi.mock('@/hooks/use-settings', () => ({
  useSettings: () => ({
    importData: mockImportData,
  }),
}));

vi.mock('@/providers/locale-provider', () => ({
  useLocale: () => ({
    t: (key: string, fallback?: string) => fallback ?? key,
  }),
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: mockToastError,
  },
}));

describe('ImportDataForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('disables import when no file is selected', () => {
    render(<ImportDataForm />);

    const importButton = screen.getByRole('button', { name: 'Import' }) as HTMLButtonElement;
    expect(importButton.disabled).toBe(true);
  });

  it('submits selected json file as form data', async () => {
    mockImportData.mockResolvedValue({ success: true, message: 'Imported' });

    render(<ImportDataForm />);

    const file = new File(['{"name":"backup"}'], 'backup.json', { type: 'application/json' });
    fireEvent.change(screen.getByLabelText('File'), {
      target: { files: [file] },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Import' }));

    await waitFor(() => expect(mockImportData).toHaveBeenCalledTimes(1));

    const formData = mockImportData.mock.calls[0][0] as FormData;
    expect(formData.get('type')).toBe('json');

    const submittedFile = formData.get('file');
    expect(submittedFile).toBeInstanceOf(File);
    expect((submittedFile as File).name).toBe('backup.json');
  });

  it('shows the returned error message when import fails', async () => {
    mockImportData.mockResolvedValue({ success: false, message: 'Import rejected' });

    render(<ImportDataForm />);

    const file = new File(['{"name":"backup"}'], 'backup.json', { type: 'application/json' });
    fireEvent.change(screen.getByLabelText('File'), {
      target: { files: [file] },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Import' }));

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith('Import rejected');
    });
  });
});
