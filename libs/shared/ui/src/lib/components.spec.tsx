import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Badge } from './Badge';
import { Button, buttonClassName } from './Button';
import { Card } from './Card';
import { EmptyState } from './EmptyState';
import { Price } from './Price';

describe('Button', () => {
  it('is a native button of type "button" by default', () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute(
      'type',
      'button',
    );
  });

  it('forwards native props and handlers', async () => {
    const onClick = vi.fn();
    render(
      <Button variant="secondary" aria-label="Retry loading" onClick={onClick}>
        Retry
      </Button>,
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Retry loading' }),
    );
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not fire clicks when disabled', async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Add
      </Button>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('merges a custom className', () => {
    render(<Button className="w-full">Go</Button>);
    expect(screen.getByRole('button', { name: 'Go' })).toHaveClass('w-full');
  });
});

describe('Price', () => {
  it('renders formatted cents', () => {
    render(<Price cents={1890} />);
    expect(screen.getByText('$18.90')).toBeInTheDocument();
  });
});

describe('Badge', () => {
  it('renders its content', () => {
    render(<Badge>jasmine</Badge>);
    expect(screen.getByText('jasmine')).toBeInTheDocument();
  });
});

describe('Card', () => {
  it('renders as the requested element with its children', () => {
    render(
      <Card as="article" aria-label="Coffee">
        body
      </Card>,
    );
    expect(screen.getByRole('article', { name: 'Coffee' })).toHaveTextContent(
      'body',
    );
  });
});

describe('EmptyState', () => {
  it('renders a heading, description and action', () => {
    render(
      <EmptyState
        title="Nothing here"
        description="Try again later."
        action={<a href="/">Home</a>}
      />,
    );
    expect(
      screen.getByRole('heading', { name: 'Nothing here' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Try again later.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument();
  });
});

describe('buttonClassName', () => {
  it('gives a link the look of a button of the same variant', () => {
    render(
      <>
        <Button>Pay</Button>
        <a href="/checkout" className={buttonClassName('primary', 'px-6')}>
          Checkout
        </a>
      </>,
    );
    const button = screen.getByRole('button', { name: 'Pay' });
    const link = screen.getByRole('link', { name: 'Checkout' });

    for (const name of button.className.split(' ')) {
      expect(link).toHaveClass(name);
    }
    expect(link).toHaveClass('px-6');
  });
});
