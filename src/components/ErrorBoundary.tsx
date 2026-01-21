import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Button } from './ui/button';
import { AlertCircle, RefreshCw, Wifi } from 'lucide-react';

/**
 * Check if error is a chunk loading failure
 */
const isChunkLoadError = (error: Error): boolean => {
  const message = error.message?.toLowerCase() || '';
  const name = error.name?.toLowerCase() || '';
  
  return (
    message.includes('loading chunk') ||
    message.includes('failed to fetch') ||
    message.includes('loading css chunk') ||
    message.includes('dynamically imported module') ||
    name.includes('chunkloaderror') ||
    // iOS specific network failures
    message.includes('network request failed') ||
    message.includes('load failed')
  );
};

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
  isChunkError: boolean;
  retryCount: number;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, isChunkError: false, retryCount: 0 };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    const isChunk = isChunkLoadError(error);
    return { 
      hasError: true, 
      error,
      isChunkError: isChunk 
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
    
    // Auto-retry chunk load errors (up to 2 times)
    if (isChunkLoadError(error) && this.state.retryCount < 2) {
      console.log('[ErrorBoundary] Chunk load error detected, auto-retrying...');
      setTimeout(() => {
        this.setState(prev => ({ 
          hasError: false, 
          error: undefined,
          isChunkError: false,
          retryCount: prev.retryCount + 1 
        }));
      }, 1000);
    }
  }

  handleRetry = () => {
    this.setState({ 
      hasError: false, 
      error: undefined, 
      isChunkError: false,
      retryCount: this.state.retryCount + 1 
    });
  };

  handleReload = () => {
    // Clear any cached chunks before reload
    if ('caches' in window) {
      caches.keys().then(names => {
        names.forEach(name => caches.delete(name));
      });
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const { isChunkError, error, retryCount } = this.state;
      
      return (
        <div className="min-h-screen flex items-center justify-center bg-background p-4">
          <div className="max-w-md w-full space-y-4 text-center">
            <div className="flex justify-center">
              {isChunkError ? (
                <Wifi className="h-16 w-16 text-orange-500" />
              ) : (
                <AlertCircle className="h-16 w-16 text-destructive" />
              )}
            </div>
            <h1 className="text-2xl font-bold text-foreground">
              {isChunkError ? 'Connection Issue' : 'Something went wrong'}
            </h1>
            <p className="text-muted-foreground">
              {isChunkError 
                ? 'Some parts of the app failed to load. This usually happens with a weak connection.'
                : 'We\'re sorry for the inconvenience. Please try refreshing the page.'
              }
            </p>
            {process.env.NODE_ENV === 'development' && error && (
              <details className="mt-4 text-left">
                <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">
                  Error details
                </summary>
                <pre className="mt-2 text-xs bg-muted p-4 rounded overflow-auto">
                  {error.toString()}
                </pre>
              </details>
            )}
            <div className="flex flex-col gap-2">
              {isChunkError && retryCount < 3 && (
                <Button
                  onClick={this.handleRetry}
                  variant="outline"
                  className="w-full"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Try Again
                </Button>
              )}
              <Button
                onClick={this.handleReload}
                className="w-full"
              >
                Refresh App
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
