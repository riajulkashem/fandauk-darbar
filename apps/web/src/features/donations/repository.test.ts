import { describe, expect, it, vi } from 'vitest';

describe('donationRepository.verifyPayment', () => {
  it('propagates API errors in API mode instead of falling back to mock', async () => {
    vi.resetModules();
    vi.doMock('@/lib/api', () => ({
      API_ENABLED: true,
      apiJson: vi.fn().mockRejectedValue(new Error('API down')),
      withApiFallback: vi.fn((apiFn: () => unknown) => apiFn()),
    }));
    const mockVerify = vi.fn().mockResolvedValue({ id: 'MOCK' });
    vi.doMock('./mock', () => ({
      createMockPayment: vi.fn(),
      getBankDetails: vi.fn(),
      getDonationPurposes: vi.fn(),
      setMockPaymentOutcome: vi.fn(),
      verifyMockPayment: mockVerify,
    }));

    const { donationRepository } = await import('./repository');
    await expect(donationRepository.verifyPayment('TXN-1')).rejects.toThrow(
      'API down',
    );
    expect(mockVerify).not.toHaveBeenCalled();
  });

  it('uses mock fallback in non-API template mode', async () => {
    vi.resetModules();
    const apiJson = vi.fn();
    vi.doMock('@/lib/api', () => ({
      API_ENABLED: false,
      apiJson,
      withApiFallback: vi.fn((_apiFn: unknown, mockFn: () => unknown) => mockFn()),
    }));
    const mockOrder = { id: 'MOCK-1', status: 'pending' };
    const mockVerify = vi.fn().mockResolvedValue(mockOrder);
    vi.doMock('./mock', () => ({
      createMockPayment: vi.fn(),
      getBankDetails: vi.fn(),
      getDonationPurposes: vi.fn(),
      setMockPaymentOutcome: vi.fn(),
      verifyMockPayment: mockVerify,
    }));

    const { donationRepository } = await import('./repository');
    await expect(donationRepository.verifyPayment('MOCK-1')).resolves.toEqual(
      mockOrder,
    );
    expect(apiJson).not.toHaveBeenCalled();
    expect(mockVerify).toHaveBeenCalledWith('MOCK-1');
  });
});
