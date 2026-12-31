import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '@/App'

describe('PlantGuard AI App', () => {
  it('renders the PlantGuard AI dashboard and navigation', () => {
    render(<App />)
    expect(screen.getAllByText(/PlantGuard AI/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Leaf Scanner/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Diagnosis History/i).length).toBeGreaterThan(0)
  })
})
