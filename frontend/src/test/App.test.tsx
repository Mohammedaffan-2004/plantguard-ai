import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '../App'

describe('PlantGuard AI App', () => {
  it('renders the PlantGuard AI dashboard and navigation', () => {
    render(<App />)
    expect(screen.getAllByText(/PlantGuard AI/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/3-Step Leaf Triage/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Farm Log/i).length).toBeGreaterThan(0)
  })
})
