from routers import wealth

# ... existing routers ...
app.include_router(wealth.router, prefix="/wealth", tags=["Wealth"])